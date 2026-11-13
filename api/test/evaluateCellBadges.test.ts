import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import type { ThemeCategory } from "../src/generated/prisma/client.js";
import { evaluateCellBadges } from "../src/services/evaluateCellBadges.js";
import {
    createSignedInUser,
    createTestBadge,
    createTestBingo,
    createTestCell,
    createTestTheme,
    createTestUser,
    ensureCardCatalogue,
} from "./fixtures.js";

// Completed cells with a book, one per theme, at positions 0..n-1. Returns the last cell id.
async function completeCells(
    userBingoId: string,
    themeIds: string[],
    book: (index: number) => { book_title?: string | null; book_author?: string } = (index) => ({
        book_title: `Livre ${index}`,
    }),
): Promise<string> {
    let lastCellId = "";
    for (const [position, themeId] of themeIds.entries()) {
        lastCellId = await createTestCell(userBingoId, themeId, position, {
            completed: true,
            ...book(position),
        });
    }
    return lastCellId;
}

const ALL_CATEGORIES: ThemeCategory[] = ["author", "title", "cover", "genre", "theme", "reading"];

describe("evaluateCellBadges", () => {
    it("refuses a cell of another user, as if it didn't exist", async () => {
        await ensureCardCatalogue();
        const caller = await createTestUser();
        const owner = await createTestUser();
        await createTestBadge({ metric: "books_read_count", threshold: 1 });
        const { userBingoId } = await createTestBingo(owner.id);
        const cellId = await completeCells(userBingoId, [await createTestTheme()]);

        await expect(evaluateCellBadges(prisma, cellId, caller.id)).rejects.toMatchObject({
            status: 404,
        });
        expect(await prisma.userBadge.count({ where: { user_id: owner.id } })).toBe(0);
    });

    it("awards the first-book badge, and only once", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const firstBook = await createTestBadge({ metric: "books_read_count", threshold: 1 });
        const { userBingoId } = await createTestBingo(user.id);
        const cellId = await completeCells(userBingoId, [await createTestTheme()]);

        expect(await evaluateCellBadges(prisma, cellId, user.id)).toContainEqual(
            expect.objectContaining({ id: firstBook.id }),
        );
        expect(await evaluateCellBadges(prisma, cellId, user.id)).toEqual([]);
    });

    it("doesn't count a joker completion (no book) as a book read", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const firstBook = await createTestBadge({ metric: "books_read_count", threshold: 1 });
        const { userBingoId } = await createTestBingo(user.id);
        const cellId = await completeCells(userBingoId, [await createTestTheme()], () => ({
            book_title: null,
            completion_source: "joker",
        }));

        const badges = await evaluateCellBadges(prisma, cellId, user.id);
        expect(badges.map((badge) => badge.id)).not.toContain(firstBook.id);
    });

    it("counts cover and title theme completions", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const cover = await createTestBadge({ metric: "cover_theme_completions", threshold: 1 });
        const title = await createTestBadge({ metric: "title_theme_completions", threshold: 1 });
        const { userBingoId } = await createTestBingo(user.id, { gridSize: 3 });
        const cellId = await completeCells(userBingoId, [
            await createTestTheme("cover"),
            await createTestTheme("title"),
        ]);

        const ids = (await evaluateCellBadges(prisma, cellId, user.id)).map((b) => b.id);
        expect(ids).toEqual(expect.arrayContaining([cover.id, title.id]));
    });

    it("awards the categories badge on the main grid only", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const chameleon = await createTestBadge({ metric: "grid_categories_covered", threshold: 6 });
        const themes = await Promise.all(ALL_CATEGORIES.map((category) => createTestTheme(category)));

        const secondary = await createTestBingo(user.id, { gridSize: 6 });
        const secondaryCell = await completeCells(secondary.userBingoId, themes);
        const fromSecondary = await evaluateCellBadges(prisma, secondaryCell, user.id);
        expect(fromSecondary.map((b) => b.id)).not.toContain(chameleon.id);

        const main = await createTestBingo(user.id, { gridSize: 6, isMain: true });
        const mainCell = await completeCells(main.userBingoId, themes);
        const fromMain = await evaluateCellBadges(prisma, mainCell, user.id);
        expect(fromMain.map((b) => b.id)).toContain(chameleon.id);
    });

    it("counts distinct authors within the grid", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const authors = await createTestBadge({ metric: "grid_distinct_authors", threshold: 3 });
        const theme = await createTestTheme();
        const { userBingoId } = await createTestBingo(user.id);

        const sameAuthor = await completeCells(userBingoId, [theme, theme, theme], (index) => ({
            book_title: `Livre ${index}`,
            book_author: "Même autrice",
        }));
        expect((await evaluateCellBadges(prisma, sameAuthor, user.id)).map((b) => b.id)).not.toContain(
            authors.id,
        );

        await prisma.userBingoCell.deleteMany({ where: { user_bingo_id: userBingoId } });
        const distinct = await completeCells(userBingoId, [theme, theme, theme], (index) => ({
            book_title: `Livre ${index}`,
            book_author: `Autrice ${index}`,
        }));
        expect((await evaluateCellBadges(prisma, distinct, user.id)).map((b) => b.id)).toContain(
            authors.id,
        );
    });

    it("awards the bingo badge once every cell of a grid is completed", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const bingo = await createTestBadge({ metric: "completed_bingos_count", threshold: 1 });
        const theme = await createTestTheme();
        const { userBingoId } = await createTestBingo(user.id, { gridSize: 3 });

        const twoOfThree = await completeCells(userBingoId, [theme, theme]);
        expect((await evaluateCellBadges(prisma, twoOfThree, user.id)).map((b) => b.id)).not.toContain(
            bingo.id,
        );
        const last = await createTestCell(userBingoId, theme, 2, {
            completed: true,
            book_title: "Livre 2",
        });
        expect((await evaluateCellBadges(prisma, last, user.id)).map((b) => b.id)).toContain(bingo.id);
    });

    it("grants the milestone cards reached", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const theme = await createTestTheme();
        const { userBingoId } = await createTestBingo(user.id);
        const cellId = await completeCells(userBingoId, Array(5).fill(theme));

        await evaluateCellBadges(prisma, cellId, user.id);

        const reasons = await prisma.userCard.findMany({
            where: { user_id: user.id },
            select: { granted_reason: true },
        });
        expect(reasons).toEqual([{ granted_reason: "grid_books_5" }]);
    });
});

describe("POST /cells/:id/evaluate-badges", () => {
    it("refuses a signed-out request", async () => {
        await request(app).post(`/cells/${randomUUID()}/evaluate-badges`).expect(401);
    });

    it("rejects an id that isn't a uuid", async () => {
        const user = await createSignedInUser();
        await user.agent.post("/cells/nope/evaluate-badges").expect(400);
    });

    it("refuses another user's cell", async () => {
        const caller = await createSignedInUser();
        const owner = await createTestUser();
        const { userBingoId } = await createTestBingo(owner.id);
        const cellId = await completeCells(userBingoId, [await createTestTheme()]);

        await caller.agent.post(`/cells/${cellId}/evaluate-badges`).expect(404);
    });

    it("returns the newly earned badges for the caller's cell", async () => {
        await ensureCardCatalogue();
        const user = await createSignedInUser();
        const firstBook = await createTestBadge({ metric: "books_read_count", threshold: 1 });
        const { userBingoId } = await createTestBingo(user.id);
        const cellId = await completeCells(userBingoId, [await createTestTheme()]);

        const res = await user.agent.post(`/cells/${cellId}/evaluate-badges`).expect(200);
        expect(res.body).toContainEqual(expect.objectContaining({ id: firstBook.id }));
    });
});
