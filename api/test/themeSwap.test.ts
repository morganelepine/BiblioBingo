import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import type { ThemePeriod } from "../src/generated/prisma/client.js";
import {
    createSignedInUser,
    createTestBingo,
    createTestCell,
    createTestGrid,
    createTestTemplate,
    createTestTheme,
    createTestUser,
    ensureCardCatalogue,
    giveTestCard,
} from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

type Agent = Awaited<ReturnType<typeof createSignedInUser>>["agent"];

const themeIdsFor = async (agent: Agent, bingoId: string, position = 0) => {
    const res = await agent
        .get("/cards/swap/themes")
        .query({ user_bingo_id: bingoId, position })
        .expect(200);
    return (res.body as { id: string }[]).map((theme) => theme.id);
};

const swap = (agent: Agent, bingoId: string, themeId: string, position = 0) =>
    agent
        .post("/cards/swap/use")
        .send({ user_bingo_id: bingoId, position, theme_id: themeId });

const cardStatus = async (id: string) =>
    (await prisma.userCard.findUniqueOrThrow({ where: { id } })).status;

async function thematicGrid(
    userId: string,
    periods: ThemePeriod[][],
    gridSize = 3,
) {
    const themeIds = await Promise.all(
        periods.map((p) => createTestTheme("genre", { periods: p })),
    );
    const template = await createTestTemplate({
        kind: "thematic",
        gridSize,
        themeIds,
    });
    const { userBingoId } = await createTestBingo(userId, {
        templateId: template.id,
        kind: "thematic",
        gridSize,
    });
    return { bingoId: userBingoId, themeIds };
}

describe("signed-out requests", () => {
    it("are refused", async () => {
        await request(app).get("/cards/swap/themes").expect(401);
        await request(app).post("/cards/swap/use").expect(401);
    });
});

describe("GET /cards/swap/themes", () => {
    it("lists the category's themes that are not on the grid, spending nothing", async () => {
        const user = await createSignedInUser();
        const card = await giveTestCard(user.id, "swap");
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const free = await createTestTheme("genre");
        const otherCategory = await createTestTheme("cover");

        const ids = await themeIdsFor(user.agent, bingoId);

        expect(ids).toContain(free);
        expect(ids).not.toContain(otherCategory);
        for (const id of themeIds) expect(ids).not.toContain(id);
        expect(await cardStatus(card.id)).toBe("available");
    });

    it("leaves out themes of the edition's larger sizes", async () => {
        const user = await createSignedInUser();
        const validFrom = daysFromNow(-3);
        const { bingoId } = await createTestGrid(user.id, { validFrom });
        const larger = await createTestTheme("genre");
        await createTestTemplate({
            gridSize: 24,
            validFrom,
            themeIds: [larger],
        });

        expect(await themeIdsFor(user.agent, bingoId)).not.toContain(larger);
    });

    it("leaves out themes the user completed on another current grid, not on a past one nor by others", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        const mine = await createTestGrid(user.id);
        await createTestCell(mine.bingoId, mine.themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
        });
        await createTestCell(mine.bingoId, mine.themeIds[1]!, 1, {
            suggested_book_title: "Idée",
        });
        // Same edition dates would leave them out anyway.
        await prisma.bingoTemplate.updateMany({
            where: { user_bingos: { some: { id: mine.bingoId } } },
            data: { valid_from: daysFromNow(-5) },
        });
        const past = await createTestGrid(user.id, {
            validFrom: daysFromNow(-40),
            validUntil: daysFromNow(-2),
        });
        const reopened = await createTestGrid(user.id, {
            validFrom: daysFromNow(-40),
            validUntil: daysFromNow(-2),
        });
        await prisma.userBingo.update({
            where: { id: reopened.bingoId },
            data: { extended_until: daysFromNow(10) },
        });
        for (const grid of [past, reopened]) {
            await createTestCell(grid.bingoId, grid.themeIds[0]!, 0, {
                completed: true,
                book_title: "Lu",
            });
        }
        const theirs = await createTestGrid((await createTestUser()).id, {
            validFrom: daysFromNow(-5),
        });
        await createTestCell(theirs.bingoId, theirs.themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
        });

        const ids = await themeIdsFor(user.agent, bingoId);

        expect(ids).not.toContain(mine.themeIds[0]);
        expect(ids).toContain(mine.themeIds[1]);
        expect(ids).toContain(past.themeIds[0]);
        expect(ids).not.toContain(reopened.themeIds[0]);
        expect(ids).toContain(theirs.themeIds[0]);
    });

    it("keeps a seasonal thematic grid in its season, whatever the category", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await thematicGrid(user.id, [
            ["winter"],
            ["winter"],
            [],
        ]);
        const winter = await createTestTheme("cover", { periods: ["winter"] });
        const anytime = await createTestTheme("genre");

        const ids = await themeIdsFor(user.agent, bingoId, 2);

        expect(ids).toContain(winter);
        expect(ids).not.toContain(anytime);
    });

    it("draws in the category for a thematic grid without a season", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await thematicGrid(user.id, [["winter"], [], []]);
        const sameCategory = await createTestTheme("genre");
        const winterCover = await createTestTheme("cover", {
            periods: ["winter"],
        });

        const ids = await themeIdsFor(user.agent, bingoId);

        expect(ids).toContain(sameCategory);
        expect(ids).not.toContain(winterCover);
    });

    it("refuses the alphabet grid, and never offers its letters elsewhere", async () => {
        const user = await createSignedInUser();
        const alphabet = await thematicGrid(user.id, [[]], 26);
        const { bingoId } = await createTestGrid(user.id);

        await user.agent
            .get("/cards/swap/themes")
            .query({ user_bingo_id: alphabet.bingoId, position: 0 })
            .expect(409);
        expect(await themeIdsFor(user.agent, bingoId)).not.toContain(
            alphabet.themeIds[0],
        );
    });
});

describe("POST /cards/swap/use", () => {
    it("changes the theme of this grid only, spending one card", async () => {
        const user = await createSignedInUser();
        const other = await createSignedInUser();
        const card = await giveTestCard(user.id, "swap");
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const { template_id } = await prisma.userBingo.findUniqueOrThrow({
            where: { id: bingoId },
        });
        await createTestBingo(other.id, { templateId: template_id });
        const themeId = await createTestTheme("genre");

        const res = await swap(user.agent, bingoId, themeId).expect(200);

        expect(res.body).toMatchObject({ id: themeId, category: "genre" });
        const themesOf = async (agent: Agent) =>
            (await agent.get("/bingos").expect(200)).body[0].cells.map(
                (cell: { theme_id: string; theme: { id: string } }) => [
                    cell.theme_id,
                    cell.theme.id,
                ],
            );
        const pairs = (ids: string[]) => ids.map((id) => [id, id]);
        expect(await themesOf(user.agent)).toEqual(
            pairs([themeId, themeIds[1]!, themeIds[2]!]),
        );
        expect(await themesOf(other.agent)).toEqual(pairs(themeIds));
        expect(
            await prisma.userCard.findUniqueOrThrow({ where: { id: card.id } }),
        ).toMatchObject({
            status: "used",
            used_on_theme_id: themeId,
            used_on_grid_id: template_id,
        });
    });

    it("logs books under the new theme, which survives emptying the cell", async () => {
        const user = await createSignedInUser();
        await giveTestCard(user.id, "swap");
        const { bingoId } = await createTestGrid(user.id);
        const themeId = await createTestTheme("genre");
        await swap(user.agent, bingoId, themeId).expect(200);

        const path = `/bingos/${bingoId}/cells/0`;
        const logged = await user.agent
            .put(path)
            .send({ book_title: "Lu" })
            .expect(200);
        expect(logged.body.theme_id).toBe(themeId);
        await user.agent.delete(path).expect(200);

        const { body } = await user.agent.get("/bingos").expect(200);
        expect(body[0].cells[0]).toMatchObject({
            theme_id: themeId,
            completed: false,
        });
    });

    it("unpins the cell's idea and keeps it in the library", async () => {
        const user = await createSignedInUser();
        await giveTestCard(user.id, "swap");
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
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

        await swap(
            user.agent,
            bingoId,
            await createTestTheme("genre"),
        ).expect(200);

        expect(
            await prisma.userBingoCell.count({ where: { id: cellId } }),
        ).toBe(0);
        expect(
            await prisma.userBook.findUniqueOrThrow({ where: { id: idea.id } }),
        ).toMatchObject({ status: "idea", linked_cell_id: null });
    });

    it("refuses without a card, leaving the theme as it was", async () => {
        const user = await createSignedInUser();
        await ensureCardCatalogue();
        const { bingoId } = await createTestGrid(user.id);

        await swap(
            user.agent,
            bingoId,
            await createTestTheme("genre"),
        ).expect(409, { error: "No swap card available" });

        expect(
            await prisma.userBingoThemeSwap.count({
                where: { user_bingo_id: bingoId },
            }),
        ).toBe(0);
    });

    it("refuses a theme it wouldn't offer, a completed cell, an expired grid or another user's, without spending", async () => {
        const user = await createSignedInUser();
        const card = await giveTestCard(user.id, "swap");
        const themeId = await createTestTheme("genre");
        const mine = await createTestGrid(user.id);
        await createTestCell(mine.bingoId, mine.themeIds[1]!, 1, {
            completed: true,
            book_title: "Lu",
        });
        const expired = await createTestGrid(user.id, {
            validFrom: daysFromNow(-40),
            validUntil: daysFromNow(-2),
        });
        const theirs = await createTestGrid((await createTestUser()).id);

        await swap(user.agent, mine.bingoId, mine.themeIds[2]!).expect(409);
        await swap(
            user.agent,
            mine.bingoId,
            await createTestTheme("cover"),
        ).expect(409);
        await swap(user.agent, mine.bingoId, themeId, 1).expect(409);
        await swap(user.agent, expired.bingoId, themeId).expect(409);
        await swap(user.agent, theirs.bingoId, themeId).expect(404);

        expect(await cardStatus(card.id)).toBe("available");
    });

    it("never spends one card twice, nor brings the same theme twice", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        const [first, second] = [
            await createTestTheme("genre"),
            await createTestTheme("genre"),
        ];
        await giveTestCard(user.id, "swap");

        const oneCard = await Promise.all([
            swap(user.agent, bingoId, first, 0),
            swap(user.agent, bingoId, second, 1),
        ]);
        expect(oneCard.map((res) => res.status).sort()).toEqual([200, 409]);

        const free = oneCard[0].status === 200 ? second : first;
        await giveTestCard(user.id, "swap");
        await giveTestCard(user.id, "swap");
        const sameTheme = await Promise.all([
            swap(user.agent, bingoId, free, 0),
            swap(user.agent, bingoId, free, 2),
        ]);
        expect(sameTheme.map((res) => res.status).sort()).toEqual([200, 409]);
    });
});
