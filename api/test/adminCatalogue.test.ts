import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { completeCell } from "../src/services/cells.js";
import {
    createSignedInUser,
    createTestBingo,
    createTestTemplate,
    createTestTheme,
    createTestUser,
    ensureCardCatalogue,
    trackForCleanup,
} from "./fixtures.js";

async function createAdmin() {
    const admin = await createSignedInUser();
    await prisma.profile.update({
        where: { id: admin.id },
        data: { is_admin: true },
    });
    return admin;
}

const label = () => `[test] ${randomUUID()}`;

const TEMPLATE = {
    kind: "thematic",
    grid_size: 3,
    valid_from: "2099-01-01",
    valid_until: "2099-03-31",
};

describe("admin catalogue routes", () => {
    const id = randomUUID();
    it.each([
        ["get", "/admin/themes"],
        ["get", "/admin/themes/usage"],
        ["post", "/admin/themes"],
        ["patch", `/admin/themes/${id}`],
        ["get", "/admin/templates"],
        ["get", `/admin/templates/${id}`],
        ["post", "/admin/templates"],
        ["patch", `/admin/templates/${id}`],
        ["delete", `/admin/templates/${id}`],
        ["get", `/admin/templates/${id}/cells`],
        ["post", `/admin/templates/${id}/cells`],
        ["patch", `/admin/template-cells/${id}`],
    ] as const)("%s %s refuses a signed-out user, then a non-admin", async (method, path) => {
        await request(app)[method](path).expect(401);
        const user = await createSignedInUser();
        await user.agent[method](path).send({}).expect(403);
    });
});

describe("themes", () => {
    it("creates, lists and updates a theme", async () => {
        const admin = await createAdmin();
        const created = await admin.agent
            .post("/admin/themes")
            .send({
                label: label(),
                category: "genre",
                periods: ["winter"],
                recommended_book_title: "Conseil",
            })
            .expect(201);
        trackForCleanup("themes", created.body.id);
        expect(created.body).toMatchObject({
            category: "genre",
            periods: ["winter"],
            recommended_book_title: "Conseil",
            recommended_book_author: null,
        });

        const list = await admin.agent.get("/admin/themes").expect(200);
        expect(list.body.map((t: { id: string }) => t.id)).toContain(
            created.body.id,
        );

        const updated = await admin.agent
            .patch(`/admin/themes/${created.body.id}`)
            .send({ category: "author" })
            .expect(200);
        // Absent keys stay as they were (no default wiping the periods).
        expect(updated.body).toMatchObject({
            category: "author",
            periods: ["winter"],
        });
    });

    it("refuses French periods, unknown categories and extra keys", async () => {
        const admin = await createAdmin();
        const base = { label: label(), category: "genre" };
        await admin.agent
            .post("/admin/themes")
            .send({ ...base, periods: ["hiver"] })
            .expect(400);
        await admin.agent
            .post("/admin/themes")
            .send({ ...base, category: "poésie" })
            .expect(400);
        await admin.agent
            .post("/admin/themes")
            .send({ ...base, id: randomUUID() })
            .expect(400);
        await admin.agent
            .patch(`/admin/themes/${randomUUID()}`)
            .send({ label: "x" })
            .expect(404);
    });

    it("lists the live grids using each theme", async () => {
        const admin = await createAdmin();
        const themeId = await createTestTheme();
        const live = await createTestTemplate({ themeIds: [themeId] });
        const archived = await createTestTemplate({ themeIds: [themeId] });
        await prisma.bingoTemplate.update({
            where: { id: archived.id },
            data: { archived_at: new Date() },
        });

        const res = await admin.agent.get("/admin/themes/usage").expect(200);

        expect(res.body[themeId]).toEqual([live.title]);
    });
});

describe("grids (templates)", () => {
    it("creates one as the admin, reads, lists and updates it", async () => {
        const admin = await createAdmin();
        const created = await admin.agent
            .post("/admin/templates")
            .send({ ...TEMPLATE, title: label() })
            .expect(201);
        trackForCleanup("templates", created.body.id);
        expect(created.body).toMatchObject({
            ...TEMPLATE,
            created_by: admin.id,
            archived_at: null,
        });

        await admin.agent
            .get(`/admin/templates/${created.body.id}`)
            .expect(200);
        const list = await admin.agent.get("/admin/templates").expect(200);
        expect(list.body.map((t: { id: string }) => t.id)).toContain(
            created.body.id,
        );

        const updated = await admin.agent
            .patch(`/admin/templates/${created.body.id}`)
            .send({ valid_until: "2099-02-28" })
            .expect(200);
        expect(updated.body.valid_until).toBe("2099-02-28");
    });

    it("publishes a 26-cell grid that players can fill to the last cell", async () => {
        const admin = await createAdmin();
        const themeId = await createTestTheme("title");
        const created = await admin.agent
            .post("/admin/templates")
            .send({
                ...TEMPLATE,
                title: label(),
                grid_size: 26,
                valid_from: "2020-01-01",
            })
            .expect(201);
        const templateId = created.body.id;
        trackForCleanup("templates", templateId);
        await admin.agent
            .post(`/admin/templates/${templateId}/cells`)
            .send({ theme_ids: Array(26).fill(themeId), start_position: 0 })
            .expect(201);

        await ensureCardCatalogue();
        const player = await createSignedInUser();
        const bingo = await player.agent
            .post("/bingos/thematic")
            .send({ template_id: templateId })
            .expect(201);
        await prisma.$transaction((tx) =>
            completeCell(tx, player.id, bingo.body.id, 25, {
                book_title: "Zazie dans le métro",
            }),
        );

        const { body } = await player.agent.get("/bingos").expect(200);
        const grid = body.find((b: { id: string }) => b.id === bingo.body.id);
        expect(grid.cells).toHaveLength(26);
        expect(grid.cells[25]).toMatchObject({ position: 25, completed: true });
    });

    it("refuses an invalid size or dates in the wrong order", async () => {
        const admin = await createAdmin();
        await admin.agent
            .post("/admin/templates")
            .send({ ...TEMPLATE, title: label(), grid_size: 10 })
            .expect(400);
        await admin.agent
            .post("/admin/templates")
            .send({ ...TEMPLATE, title: label(), valid_from: "2099-04-01" })
            .expect(400);

        const template = await createTestTemplate();
        // Only one date sent: checked against the other one already stored.
        await admin.agent
            .patch(`/admin/templates/${template.id}`)
            .send({ valid_from: "2199-01-01" })
            .expect(400);
    });

    it("refuses a new size once the grid has themes", async () => {
        const admin = await createAdmin();
        const empty = await createTestTemplate({ gridSize: 12 });
        const filled = await createTestTemplate({
            gridSize: 12,
            themeIds: [await createTestTheme()],
        });

        await admin.agent
            .patch(`/admin/templates/${empty.id}`)
            .send({ grid_size: 24 })
            .expect(200);
        await admin.agent
            .patch(`/admin/templates/${filled.id}`)
            .send({ grid_size: 24 })
            .expect(409);
        await admin.agent
            .patch(`/admin/templates/${filled.id}`)
            .send({ grid_size: 12, title: "Même taille" })
            .expect(200);
    });

    it("deletes a grid with its cells, unless players added it", async () => {
        const admin = await createAdmin();
        const unused = await createTestTemplate({
            themeIds: [await createTestTheme()],
        });
        const player = await createTestUser();
        const { templateId: used } = await createTestBingo(player.id);

        await admin.agent.delete(`/admin/templates/${unused.id}`).expect(204);
        expect(
            await prisma.bingoTemplateCell.count({
                where: { template_id: unused.id },
            }),
        ).toBe(0);

        await admin.agent.delete(`/admin/templates/${used}`).expect(409);
        expect(
            await prisma.bingoTemplate.findUnique({ where: { id: used } }),
        ).not.toBeNull();
    });
});

describe("grid cells", () => {
    it("places themes on consecutive positions and lists them in order", async () => {
        const admin = await createAdmin();
        const template = await createTestTemplate({ gridSize: 3 });
        const themes = [await createTestTheme(), await createTestTheme()];

        const res = await admin.agent
            .post(`/admin/templates/${template.id}/cells`)
            .send({ theme_ids: themes, start_position: 1 })
            .expect(201);

        expect(
            res.body.map((c: { position: number; theme_id: string }) => [
                c.position,
                c.theme_id,
            ]),
        ).toEqual([
            [1, themes[0]],
            [2, themes[1]],
        ]);
        expect(res.body[0].theme.id).toBe(themes[0]);
    });

    it("refuses positions beyond the size, already taken, or unknown themes", async () => {
        const admin = await createAdmin();
        const themeId = await createTestTheme();
        const template = await createTestTemplate({
            gridSize: 3,
            themeIds: [themeId],
        });
        const path = `/admin/templates/${template.id}/cells`;

        await admin.agent
            .post(path)
            .send({ theme_ids: [themeId, themeId, themeId], start_position: 1 })
            .expect(400);
        await admin.agent
            .post(path)
            .send({ theme_ids: [themeId], start_position: 0 })
            .expect(409);
        await admin.agent
            .post(path)
            .send({ theme_ids: [randomUUID()], start_position: 1 })
            .expect(404);
        expect(
            await prisma.bingoTemplateCell.count({
                where: { template_id: template.id },
            }),
        ).toBe(1);
    });

    it("changes a cell's theme only while no player has the grid", async () => {
        const admin = await createAdmin();
        const [first, second] = [
            await createTestTheme(),
            await createTestTheme(),
        ];
        const template = await createTestTemplate({ themeIds: [first] });
        const cell = await prisma.bingoTemplateCell.findFirstOrThrow({
            where: { template_id: template.id },
        });
        const path = `/admin/template-cells/${cell.id}`;

        const res = await admin.agent
            .patch(path)
            .send({ theme_id: second })
            .expect(200);
        expect(res.body.theme_id).toBe(second);

        const player = await createTestUser();
        await createTestBingo(player.id, { templateId: template.id });
        await admin.agent.patch(path).send({ theme_id: first }).expect(409);
        await admin.agent
            .patch(`/admin/template-cells/${randomUUID()}`)
            .send({ theme_id: first })
            .expect(404);
    });
});
