import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { deleteAccount } from "../src/services/account.js";
import { evaluateCellBadges } from "../src/services/evaluateCellBadges.js";
import {
    createSignedInUser,
    createTestBadge,
    createTestBingo,
    createTestCell,
    createTestFriendship,
    createTestTemplate,
    createTestTheme,
    ensureCardCatalogue,
    giveTestCard,
    trackForCleanup,
} from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;
const isoDay = (days: number) =>
    new Date(Date.now() + days * DAY).toISOString().slice(0, 10);

type Agent = Awaited<ReturnType<typeof createSignedInUser>>["agent"];

const createThemes = (count: number) =>
    Promise.all(Array.from({ length: count }, () => createTestTheme()));

const post = (agent: Agent, body: object) =>
    agent.post("/bingos/custom").send({ title: "Ma grille", ...body });

// A 3-cell custom grid, made through the API.
async function customGrid(agent: Agent, body: { valid_until?: string } = {}) {
    const themeIds = await createThemes(3);
    const res = await post(agent, { theme_ids: themeIds, ...body }).expect(201);
    const bingoId: string = res.body.id;
    const { template_id: templateId } =
        await prisma.userBingo.findUniqueOrThrow({ where: { id: bingoId } });
    trackForCleanup("templates", templateId);
    return { bingoId, templateId, themeIds };
}

const expire = (templateId: string) =>
    prisma.bingoTemplate.update({
        where: { id: templateId },
        data: {
            valid_from: new Date(Date.now() - 10 * DAY),
            valid_until: new Date(Date.now() - 2 * DAY),
        },
    });

const templateThemes = async (templateId: string) =>
    (
        await prisma.bingoTemplateCell.findMany({
            where: { template_id: templateId },
            orderBy: { position: "asc" },
        })
    ).map((cell) => cell.theme_id);

describe("signed-out requests", () => {
    it.each([
        ["get", "/themes"],
        ["post", "/bingos/custom"],
        ["patch", `/bingos/custom/${randomUUID()}`],
        ["put", `/bingos/custom/${randomUUID()}/archive`],
        ["delete", `/bingos/custom/${randomUUID()}/archive`],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("GET /themes", () => {
    it("lists themes without their recommendation, nor the alphabet's letters", async () => {
        const { agent } = await createSignedInUser();
        const theme = await createTestTheme("cover", {
            recommended_book_title: "Secret",
        });
        const letter = await createTestTheme();
        await createTestTemplate({
            kind: "thematic",
            gridSize: 26,
            themeIds: [letter],
        });

        const { body } = await agent.get("/themes").expect(200);

        const found = body.find((row: { id: string }) => row.id === theme);
        expect(Object.keys(found).sort()).toEqual(["category", "id", "label"]);
        expect(body.map((row: { id: string }) => row.id)).not.toContain(letter);
    });
});

describe("POST /bingos/custom", () => {
    it("creates an open-ended grid in the chosen order, without any card", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await customGrid(user.agent);

        const { body } = await user.agent.get("/bingos").expect(200);

        expect(body).toMatchObject([
            {
                id: bingoId,
                title: "Ma grille",
                kind: "custom",
                grid_size: 3,
                valid_from: isoDay(0),
                valid_until: null,
                cells: themeIds.map((theme_id, position) => ({
                    position,
                    theme_id,
                })),
            },
        ]);
        expect(
            await prisma.userCard.count({ where: { user_id: user.id } }),
        ).toBe(0);
    });

    it("keeps the end date", async () => {
        const user = await createSignedInUser();
        await customGrid(user.agent, { valid_until: isoDay(30) });
        const { body } = await user.agent.get("/bingos").expect(200);
        expect(body[0].valid_until).toBe(isoDay(30));
    });

    it("refuses an unsupported size, a duplicate theme, a past end or an empty title", async () => {
        const { agent } = await createSignedInUser();
        const themes = await createThemes(4);
        const three = themes.slice(0, 3);

        await post(agent, { theme_ids: themes }).expect(400);
        await post(agent, {
            theme_ids: [themes[0], themes[1], themes[0]],
        }).expect(400);
        await post(agent, {
            theme_ids: three,
            valid_until: isoDay(-2),
        }).expect(400);
        await post(agent, { theme_ids: three, title: "  " }).expect(400);
    });

    it("refuses an unknown theme and a letter of the alphabet", async () => {
        const { agent } = await createSignedInUser();
        const [a, b, letter] = await createThemes(3);
        await createTestTemplate({
            kind: "thematic",
            gridSize: 26,
            themeIds: [letter!],
        });
        await post(agent, { theme_ids: [a, b, randomUUID()] }).expect(404);
        await post(agent, { theme_ids: [a, b, letter] }).expect(404);
    });

    it("refuses a 6th ongoing grid, finished and expired ones aside", async () => {
        const user = await createSignedInUser();
        const grids = [];
        for (let i = 0; i < 5; i++) grids.push(await customGrid(user.agent));
        const extra = { theme_ids: await createThemes(3) };
        await post(user.agent, extra).expect(409);

        await expire(grids[0]!.templateId);
        await customGrid(user.agent);
        await post(user.agent, extra).expect(409);

        const finished = grids[1]!;
        await Promise.all(
            finished.themeIds.map((theme, position) =>
                createTestCell(finished.bingoId, theme, position, {
                    completed: true,
                }),
            ),
        );
        await customGrid(user.agent);
    });
});

describe("PATCH /bingos/custom/:id", () => {
    const patch = (agent: Agent, id: string, body: object) =>
        agent.patch(`/bingos/custom/${id}`).send(body);

    it("renames the grid and changes an empty cell's theme, unpinning its idea", async () => {
        const user = await createSignedInUser();
        const { bingoId, templateId, themeIds } = await customGrid(user.agent);
        const cellId = await createTestCell(bingoId, themeIds[1]!, 1, {
            suggested_book_title: "Idée",
        });
        const idea = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "idea",
                book_title: "Idée",
                linked_cell_id: cellId,
            },
        });
        const theme = await createTestTheme();

        await patch(user.agent, bingoId, {
            title: "Renommée",
            themes: [{ position: 1, theme_id: theme }],
        }).expect(204);

        const { body } = await user.agent.get("/bingos").expect(200);
        expect(body[0].title).toBe("Renommée");
        expect(body[0].cells[1]).toMatchObject({ id: null, theme_id: theme });
        expect(await templateThemes(templateId)).toEqual([
            themeIds[0],
            theme,
            themeIds[2],
        ]);
        expect(
            await prisma.userBook.findUniqueOrThrow({ where: { id: idea.id } }),
        ).toMatchObject({ linked_cell_id: null });
    });

    it("lets two cells exchange their themes", async () => {
        const user = await createSignedInUser();
        const { bingoId, templateId, themeIds } = await customGrid(user.agent);
        await patch(user.agent, bingoId, {
            themes: [
                { position: 0, theme_id: themeIds[1] },
                { position: 1, theme_id: themeIds[0] },
            ],
        }).expect(204);
        expect(await templateThemes(templateId)).toEqual([
            themeIds[1],
            themeIds[0],
            themeIds[2],
        ]);
    });

    it("refuses a completed cell and a theme already there, renaming nothing", async () => {
        const user = await createSignedInUser();
        const { bingoId, templateId, themeIds } = await customGrid(user.agent);
        await createTestCell(bingoId, themeIds[0]!, 0, { completed: true });
        const theme = await createTestTheme();

        await patch(user.agent, bingoId, {
            title: "Renommée",
            themes: [{ position: 0, theme_id: theme }],
        }).expect(409);
        await patch(user.agent, bingoId, {
            themes: [{ position: 1, theme_id: themeIds[2] }],
        }).expect(409);

        expect(await templateThemes(templateId)).toEqual(themeIds);
        expect(
            await prisma.userBingo.findUniqueOrThrow({ where: { id: bingoId } }),
        ).toMatchObject({ title: "Ma grille" });
    });

    it("only renames an expired grid", async () => {
        const user = await createSignedInUser();
        const { bingoId, templateId } = await customGrid(user.agent);
        await expire(templateId);
        await patch(user.agent, bingoId, { title: "Finie" }).expect(204);
        await patch(user.agent, bingoId, {
            themes: [{ position: 0, theme_id: await createTestTheme() }],
        }).expect(409);
    });

    it("refuses someone else's grid, and a published one", async () => {
        const [owner, other] = [
            await createSignedInUser(),
            await createSignedInUser(),
        ];
        const { bingoId } = await customGrid(owner.agent);
        await patch(other.agent, bingoId, { title: "Volée" }).expect(404);

        const { userBingoId } = await createTestBingo(other.id, {
            kind: "thematic",
        });
        await patch(other.agent, userBingoId, { title: "Non" }).expect(409);
    });
});

describe("/bingos/custom/:id/archive", () => {
    const archive = (agent: Agent, id: string) =>
        agent.put(`/bingos/custom/${id}/archive`);
    const reopen = (agent: Agent, id: string) =>
        agent.delete(`/bingos/custom/${id}/archive`);
    const logBook = (agent: Agent, id: string) =>
        agent.put(`/bingos/${id}/cells/0`).send({ book_title: "Lu" });

    it("closes a grid made today, still listed, until it is reopened", async () => {
        const { agent } = await createSignedInUser();
        const { bingoId } = await customGrid(agent);

        await archive(agent, bingoId).expect(204);
        await archive(agent, bingoId).expect(204);
        const { body: archived } = await agent.get("/bingos").expect(200);
        expect(archived).toMatchObject([
            { id: bingoId, valid_until: isoDay(-1) },
        ]);
        await logBook(agent, bingoId).expect(409);

        await reopen(agent, bingoId).expect(204);
        const { body: reopened } = await agent.get("/bingos").expect(200);
        expect(reopened).toMatchObject([{ id: bingoId, valid_until: null }]);
        await logBook(agent, bingoId).expect(200);
    });

    it("frees a place among the ongoing grids, needed again to reopen", async () => {
        const { agent } = await createSignedInUser();
        const { bingoId } = await customGrid(agent);
        for (let i = 0; i < 4; i++) await customGrid(agent);

        await archive(agent, bingoId).expect(204);
        await customGrid(agent);
        await reopen(agent, bingoId).expect(409);

        const { body } = await agent.get("/bingos").expect(200);
        expect(
            body.find((row: { id: string }) => row.id === bingoId).valid_until,
        ).toBe(isoDay(-1));
    });

    it("gives a reopened grid its end date back, unless it has passed", async () => {
        const { agent } = await createSignedInUser();
        const { bingoId, templateId } = await customGrid(agent, {
            valid_until: isoDay(30),
        });
        await archive(agent, bingoId).expect(204);
        await logBook(agent, bingoId).expect(409);
        await reopen(agent, bingoId).expect(204);
        const { body } = await agent.get("/bingos").expect(200);
        expect(body[0].valid_until).toBe(isoDay(30));

        await archive(agent, bingoId).expect(204);
        await expire(templateId);
        await reopen(agent, bingoId).expect(410);
    });

    it("refuses an expired grid, a published one and someone else's", async () => {
        const [owner, other] = [
            await createSignedInUser(),
            await createSignedInUser(),
        ];
        const expired = await customGrid(owner.agent);
        await expire(expired.templateId);
        await archive(owner.agent, expired.bingoId).expect(409);
        const { userBingoId } = await createTestBingo(owner.id, {
            kind: "thematic",
        });
        await archive(owner.agent, userBingoId).expect(409);
        await reopen(owner.agent, userBingoId).expect(409);

        const { bingoId } = await customGrid(owner.agent);
        await archive(other.agent, bingoId).expect(404);
        await reopen(other.agent, bingoId).expect(404);
    });
});

describe("a custom grid elsewhere", () => {
    it("goes away with its template, its books back to the library", async () => {
        const user = await createSignedInUser();
        const { bingoId, templateId, themeIds } = await customGrid(user.agent);
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
        });

        const { body } = await user.agent
            .delete(`/bingos/${bingoId}`)
            .expect(200);

        expect(body.user_books).toMatchObject([{ book_title: "Lu" }]);
        expect(
            await prisma.bingoTemplate.count({ where: { id: templateId } }),
        ).toBe(0);
    });

    it("goes away with the account, unlike a published grid", async () => {
        const user = await createSignedInUser();
        const { templateId } = await customGrid(user.agent);
        const published = await createTestTemplate({ kind: "thematic" });
        await prisma.bingoTemplate.update({
            where: { id: published.id },
            data: { created_by: user.id },
        });

        await deleteAccount(prisma, user.id);

        const left = await prisma.bingoTemplate.findMany({
            where: { id: { in: [templateId, published.id] } },
        });
        expect(left.map((row) => row.id)).toEqual([published.id]);
    });

    it("is seen by friends, but can't be added by anyone", async () => {
        const [owner, friend] = [
            await createSignedInUser(),
            await createSignedInUser(),
        ];
        await createTestFriendship(owner.id, friend.id);
        const { bingoId, templateId } = await customGrid(owner.agent);

        const { body } = await friend.agent
            .get(`/friends/${owner.id}/bingos`)
            .expect(200);
        expect(body.map((row: { id: string }) => row.id)).toEqual([bingoId]);
        await friend.agent
            .post("/bingos/thematic")
            .send({ template_id: templateId })
            .expect(404);
        const { body: published } = await request(app).get(
            "/templates?kind=thematic",
        );
        expect(published.map((row: { id: string }) => row.id)).not.toContain(
            templateId,
        );
    });

    it("stays out of the backoffice", async () => {
        const [owner, admin] = [
            await createSignedInUser(),
            await createSignedInUser(),
        ];
        await prisma.profile.update({
            where: { id: admin.id },
            data: { is_admin: true },
        });
        const { templateId, themeIds } = await customGrid(owner.agent);

        const { body: templates } = await admin.agent
            .get("/admin/templates")
            .expect(200);
        expect(templates.map((row: { id: string }) => row.id)).not.toContain(
            templateId,
        );
        await admin.agent.get(`/admin/templates/${templateId}`).expect(404);
        await admin.agent
            .patch(`/admin/templates/${templateId}`)
            .send({ title: "Non" })
            .expect(404);
        const { body: usage } = await admin.agent
            .get("/admin/themes/usage")
            .expect(200);
        expect(usage[themeIds[0]!]).toBeUndefined();
        await admin.agent
            .post("/admin/templates")
            .send({
                title: "Non",
                kind: "custom",
                grid_size: 3,
                valid_from: isoDay(0),
                valid_until: isoDay(1),
            })
            .expect(400);
    });

    it("takes a joker and a flashback, but neither a swap nor a late card", async () => {
        const user = await createSignedInUser();
        for (const code of ["joker", "flashback", "swap", "late"] as const) {
            await giveTestCard(user.id, code);
        }
        const { bingoId, templateId } = await customGrid(user.agent);
        const at = (position: number) => ({ user_bingo_id: bingoId, position });

        await user.agent.post("/cards/joker/use").send(at(0)).expect(200);
        const read = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "read",
                book_title: "Ancien",
                read_at: new Date(Date.now() - 40 * DAY),
            },
        });
        await user.agent
            .post("/cards/flashback/play")
            .send({ ...at(1), user_book_id: read.id })
            .expect(200);

        await user.agent.get("/cards/swap/themes").query(at(2)).expect(409);
        await user.agent
            .post("/cards/swap/use")
            .send({ ...at(2), theme_id: await createTestTheme() })
            .expect(409);
        await expire(templateId);
        await user.agent.post(`/bingos/${bingoId}/extend`).expect(409);
        expect(
            await prisma.userCard.count({
                where: { user_id: user.id, status: "available" },
            }),
        ).toBe(2);
    });

    it("refuses a flashback for a book read since the grid started", async () => {
        const user = await createSignedInUser();
        await giveTestCard(user.id, "flashback");
        const { bingoId } = await customGrid(user.agent);
        const read = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "read",
                book_title: "Récent",
                read_at: new Date(),
            },
        });
        await user.agent
            .post("/cards/flashback/play")
            .send({
                user_bingo_id: bingoId,
                position: 0,
                user_book_id: read.id,
            })
            .expect(409);
    });

    it("counts its books for badges, but not as a finished grid", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const finished = await createTestBadge({
            metric: "completed_bingos_count",
            threshold: 1,
        });
        const books = await createTestBadge({
            metric: "books_read_count",
            threshold: 3,
        });
        const { bingoId, themeIds } = await customGrid(user.agent);
        const cells = await Promise.all(
            themeIds.map((theme, position) =>
                createTestCell(bingoId, theme, position, {
                    completed: true,
                    book_title: "Lu",
                }),
            ),
        );

        const badges = await evaluateCellBadges(prisma, cells[0]!, user.id);

        const codes = badges.map((badge) => badge.code);
        expect(codes).toContain(books.code);
        expect(codes).not.toContain(finished.code);
    });
});
