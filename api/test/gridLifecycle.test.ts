import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { addOneMonth, mainGridTierReason } from "../src/services/gridLifecycle.js";
import {
    createSignedInUser,
    createTestBingo,
    createTestCell,
    createTestTemplate,
    createTestTheme,
    createTestUser,
    ensureCardCatalogue,
    giveTestCard,
} from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

async function grantedCards(userId: string) {
    const cards = await prisma.userCard.findMany({
        where: { user_id: userId, granted_reason: { not: null } },
        select: { granted_reason: true, card: { select: { code: true } } },
    });
    return cards.map((row) => `${row.card.code}:${row.granted_reason}`).sort();
}

const thematic = (
    options: { from?: number; until?: number; gridSize?: number } = {},
) =>
    createTestTemplate({
        kind: "thematic",
        gridSize: options.gridSize ?? 6,
        validFrom: daysFromNow(options.from ?? -10),
        validUntil: daysFromNow(options.until ?? 20),
    });

describe("signed-out requests", () => {
    const id = randomUUID();
    it.each([
        ["delete", `/bingos/${id}`],
        ["patch", "/bingos/main"],
        ["post", "/bingos/thematic"],
        ["post", `/bingos/${id}/extend`],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("POST /bingos/thematic", () => {
    it("adds a current template, with a Joker for 6 cells or more", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const template = await thematic();

        const res = await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id })
            .expect(201);

        expect(
            await prisma.userBingo.findUniqueOrThrow({
                where: { id: res.body.id },
            }),
        ).toMatchObject({
            user_id: user.id,
            template_id: template.id,
            title: template.title,
            grid_size: 6,
        });
        expect(await grantedCards(user.id)).toEqual([
            `joker:thematic_bingo:${template.id}`,
        ]);
    });

    it("grants no card for a 3-cell grid", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const template = await thematic({ gridSize: 3 });

        await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id })
            .expect(201);

        expect(await grantedCards(user.id)).toEqual([]);
    });

    it("alternates Joker and Flashback, whatever the other cards received", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const templates = [await thematic(), await thematic(), await thematic()];

        for (const { id } of templates) {
            await user.agent
                .post("/bingos/thematic")
                .send({ template_id: id })
                .expect(201);
            await giveTestCard(user.id, "joker");
        }

        expect(await grantedCards(user.id)).toEqual(
            [
                `joker:thematic_bingo:${templates[0]!.id}`,
                `flashback:thematic_bingo:${templates[1]!.id}`,
                `joker:thematic_bingo:${templates[2]!.id}`,
            ].sort(),
        );
    });

    it("alternates even when two grids are added at once", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const templates = [await thematic(), await thematic()];

        await Promise.all(
            templates.map(({ id }) =>
                user.agent
                    .post("/bingos/thematic")
                    .send({ template_id: id })
                    .expect(201),
            ),
        );

        const codes = (await grantedCards(user.id)).map(
            (card) => card.split(":")[0],
        );
        expect(codes).toEqual(["flashback", "joker"]);
    });

    it("grants neither card again after removing and re-adding the template", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const template = await thematic();

        const first = await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id });
        await user.agent.delete(`/bingos/${first.body.id}`).expect(200);
        await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id })
            .expect(201);

        expect(await grantedCards(user.id)).toEqual([
            `joker:thematic_bingo:${template.id}`,
        ]);
    });

    it("unlocks an upcoming template with a grid card, and spends it", async () => {
        const user = await createSignedInUser();
        const template = await thematic({ from: 10, until: 40 });
        const card = await giveTestCard(user.id, "grid");

        await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id, use_grid_card: true })
            .expect(201);

        expect(
            await prisma.userCard.findUniqueOrThrow({ where: { id: card.id } }),
        ).toMatchObject({
            status: "used",
            used_on_grid_id: template.id,
        });
    });

    it.each([
        ["an upcoming template without a card", { from: 10, until: 40 }, false],
        ["a card on a template already available", {}, true],
        ["an expired template", { from: -40, until: -1 }, false],
    ] as const)("refuses %s", async (_label, dates, useGridCard) => {
        const user = await createSignedInUser();
        await giveTestCard(user.id, "grid");
        const template = await thematic(dates);

        await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id, use_grid_card: useGridCard })
            .expect(409);

        expect(
            await prisma.userBingo.count({ where: { user_id: user.id } }),
        ).toBe(0);
    });

    it("refuses an upcoming template when no grid card is left", async () => {
        const user = await createSignedInUser();
        const template = await thematic({ from: 10, until: 40 });
        await ensureCardCatalogue();

        await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id, use_grid_card: true })
            .expect(409, { error: "No grid card available" });
    });

    it("refuses a template already added, even twice at once", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const template = await thematic();

        const results = await Promise.all(
            [1, 2].map(() =>
                user.agent
                    .post("/bingos/thematic")
                    .send({ template_id: template.id }),
            ),
        );

        expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
        expect(
            await prisma.userBingo.count({ where: { user_id: user.id } }),
        ).toBe(1);
    });

    it("refuses a constant template", async () => {
        const user = await createSignedInUser();
        const template = await createTestTemplate();
        await user.agent
            .post("/bingos/thematic")
            .send({ template_id: template.id })
            .expect(404);
    });
});

describe("DELETE /bingos/:id", () => {
    it("removes a thematic grid, its books back to the library", async () => {
        const user = await createSignedInUser();
        const theme = await createTestTheme();
        const template = await createTestTemplate({
            kind: "thematic",
            themeIds: [theme, theme],
        });
        const { userBingoId } = await createTestBingo(user.id, {
            templateId: template.id,
        });
        await createTestCell(userBingoId, theme, 0, {
            completed: true,
            book_title: "Lu",
            book_note: "Note",
        });
        await createTestCell(userBingoId, theme, 1, {
            completed: true,
            completion_source: "joker",
        });

        const res = await user.agent
            .delete(`/bingos/${userBingoId}`)
            .expect(200);

        expect(res.body.user_books).toMatchObject([
            { book_title: "Lu", book_note: "Note", status: "read" },
        ]);
        expect(
            await prisma.userBingo.count({ where: { id: userBingoId } }),
        ).toBe(0);
    });

    it("refuses the main (constant) grid", async () => {
        const user = await createSignedInUser();
        const { userBingoId } = await createTestBingo(user.id, {
            isMain: true,
        });
        await user.agent.delete(`/bingos/${userBingoId}`).expect(409);
    });

    it("refuses another user's grid", async () => {
        const user = await createSignedInUser();
        const { userBingoId } = await createTestBingo(
            (await createTestUser()).id,
            { kind: "thematic" },
        );
        await user.agent.delete(`/bingos/${userBingoId}`).expect(404);
        expect(
            await prisma.userBingo.count({ where: { id: userBingoId } }),
        ).toBe(1);
    });
});

describe("PATCH /bingos/main", () => {
    async function mainGrid(userId: string, gridSize: number) {
        const theme = await createTestTheme();
        const template = await createTestTemplate({
            gridSize,
            themeIds: Array(gridSize).fill(theme),
        });
        const { userBingoId } = await createTestBingo(userId, {
            templateId: template.id,
            gridSize,
            isMain: true,
        });
        return { userBingoId, theme };
    }

    it("moves the main grid to the current edition of the new size", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const { userBingoId } = await mainGrid(user.id, 12);
        const bigger = await createTestTemplate({ gridSize: 24 });

        await user.agent
            .patch("/bingos/main")
            .send({ grid_size: 24 })
            .expect(204);

        expect(
            await prisma.userBingo.findUniqueOrThrow({
                where: { id: userBingoId },
            }),
        ).toMatchObject({
            template_id: bigger.id,
            title: bigger.title,
            grid_size: 24,
        });
        const profile = await prisma.profile.findUniqueOrThrow({
            where: { id: user.id },
        });
        expect(profile.main_grid_size).toBe(24);
    });

    it("refuses an expired main grid, left to the yearly renewal", async () => {
        const user = await createSignedInUser();
        const expired = await createTestTemplate({
            gridSize: 12,
            validFrom: daysFromNow(-400),
            validUntil: daysFromNow(-1),
        });
        const { userBingoId } = await createTestBingo(user.id, {
            templateId: expired.id,
            gridSize: 12,
            isMain: true,
        });
        await createTestTemplate({ gridSize: 24 });

        await user.agent
            .patch("/bingos/main")
            .send({ grid_size: 24 })
            .expect(409);

        expect(
            await prisma.userBingo.findUniqueOrThrow({
                where: { id: userBingoId },
            }),
        ).toMatchObject({ template_id: expired.id, grid_size: 12 });
    });

    it("puts the books of dropped cells back in the library when shrinking", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const { userBingoId, theme } = await mainGrid(user.id, 12);
        await createTestTemplate({ gridSize: 6 });
        await createTestCell(userBingoId, theme, 2, {
            completed: true,
            book_title: "Gardé",
        });
        await createTestCell(userBingoId, theme, 8, {
            completed: true,
            book_title: "Retiré",
        });

        await user.agent
            .patch("/bingos/main")
            .send({ grid_size: 6 })
            .expect(204);

        const cells = await prisma.userBingoCell.findMany({
            where: { user_bingo_id: userBingoId },
        });
        expect(cells.map((cell) => cell.book_title)).toEqual(["Gardé"]);
        const books = await prisma.userBook.findMany({
            where: { user_id: user.id },
        });
        expect(books).toMatchObject([{ book_title: "Retiré", status: "read" }]);
    });

    it("grants the size tier cards once per edition: a Joker at 24, a Flashback at 48", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        await mainGrid(user.id, 12);
        const edition24 = await createTestTemplate({ gridSize: 24 });
        await createTestTemplate({ gridSize: 48 });
        const { valid_from } = await prisma.bingoTemplate.findUniqueOrThrow({
            where: { id: edition24.id },
        });
        const reason = mainGridTierReason(valid_from);
        expect(reason).toBe(`main_grid_tier:${valid_from.getUTCFullYear()}`);

        const resize = (grid_size: number) =>
            user.agent.patch("/bingos/main").send({ grid_size }).expect(204);
        await resize(24);
        expect(await grantedCards(user.id)).toEqual([`joker:${reason}`]);

        await resize(48);
        await resize(24);
        await resize(48);
        expect(await grantedCards(user.id)).toEqual([
            `flashback:${reason}`,
            `joker:${reason}`,
        ]);
    });

    it("grants the tier cards again on a later edition", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        await mainGrid(user.id, 12);
        const thisEdition = await createTestTemplate({ gridSize: 24 });
        await user.agent.patch("/bingos/main").send({ grid_size: 24 }).expect(204);

        // Another edition, started in another year, becomes the current one.
        await prisma.bingoTemplate.update({
            where: { id: thisEdition.id },
            data: { archived_at: new Date() },
        });
        await createTestTemplate({
            gridSize: 24,
            validFrom: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000),
        });
        await user.agent.patch("/bingos/main").send({ grid_size: 24 }).expect(204);

        const jokers = (await grantedCards(user.id)).filter((card) =>
            card.startsWith("joker:main_grid_tier:"),
        );
        expect(new Set(jokers).size).toBe(2);
    });

    it("refuses a size without a current edition", async () => {
        const user = await createSignedInUser();
        await mainGrid(user.id, 12);
        await user.agent
            .patch("/bingos/main")
            .send({ grid_size: 36 })
            .expect(409);
    });

    it.each([9, 26])("refuses %i, not a main grid size", async (grid_size) => {
        const user = await createSignedInUser();
        await user.agent
            .patch("/bingos/main")
            .send({ grid_size })
            .expect(400);
    });
});

describe("POST /bingos/:id/extend", () => {
    it("adds one month, clamped to the end of the next month", () => {
        expect(addOneMonth(new Date("2026-10-22"))).toEqual(
            new Date("2026-11-22"),
        );
        expect(addOneMonth(new Date("2026-01-31"))).toEqual(
            new Date("2026-02-28"),
        );
        expect(addOneMonth(new Date("2026-12-15"))).toEqual(
            new Date("2027-01-15"),
        );
    });

    async function expiredThematic(userId: string) {
        const template = await thematic({ from: -40, until: -2 });
        const { userBingoId } = await createTestBingo(userId, {
            templateId: template.id,
        });
        return { userBingoId, templateId: template.id };
    }

    it("reopens an expired thematic grid for a month, spending a late card", async () => {
        const user = await createSignedInUser();
        const { userBingoId, templateId } = await expiredThematic(user.id);
        const card = await giveTestCard(user.id, "late");

        const res = await user.agent
            .post(`/bingos/${userBingoId}/extend`)
            .expect(200);

        const today = new Date(new Date().toISOString().slice(0, 10));
        expect(res.body).toEqual({
            extended_until: addOneMonth(today).toISOString().slice(0, 10),
        });
        expect(
            await prisma.userCard.findUniqueOrThrow({ where: { id: card.id } }),
        ).toMatchObject({
            status: "used",
            used_on_grid_id: templateId,
        });
    });

    it("refuses a grid that hasn't expired, or a constant one", async () => {
        const user = await createSignedInUser();
        await giveTestCard(user.id, "late");
        const current = await createTestBingo(user.id, {
            templateId: (await thematic()).id,
        });
        const constant = await createTestBingo(user.id);

        await user.agent
            .post(`/bingos/${current.userBingoId}/extend`)
            .expect(409);
        await user.agent
            .post(`/bingos/${constant.userBingoId}/extend`)
            .expect(409);
    });

    it("reopens a grid only once, even twice at once", async () => {
        const user = await createSignedInUser();
        const { userBingoId } = await expiredThematic(user.id);
        await giveTestCard(user.id, "late");
        await giveTestCard(user.id, "late");

        const results = await Promise.all(
            [1, 2].map(() => user.agent.post(`/bingos/${userBingoId}/extend`)),
        );

        expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
        expect(
            await prisma.userCard.count({
                where: { user_id: user.id, status: "used" },
            }),
        ).toBe(1);
    });

    it("refuses without a late card", async () => {
        const user = await createSignedInUser();
        const { userBingoId } = await expiredThematic(user.id);
        await ensureCardCatalogue();

        await user.agent
            .post(`/bingos/${userBingoId}/extend`)
            .expect(409, { error: "No late card available" });
    });

    it("refuses another user's grid", async () => {
        const user = await createSignedInUser();
        await giveTestCard(user.id, "late");
        const { userBingoId } = await expiredThematic(
            (await createTestUser()).id,
        );

        await user.agent.post(`/bingos/${userBingoId}/extend`).expect(404);
    });
});
