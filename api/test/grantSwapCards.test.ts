import { describe, expect, it } from "vitest";
import { grantSwapCards } from "../scripts/swapCard/grant.js";
import { prisma } from "../src/db/prisma.js";
import { awardMilestoneCards } from "../src/services/milestoneCards.js";
import {
    createTestBingo,
    createTestTheme,
    createTestUser,
    ensureCardCatalogue,
} from "./fixtures.js";

const swapReasons = async (userId: string) =>
    (
        await prisma.userCard.findMany({
            where: { user_id: userId, card: { code: "swap" } },
            select: { granted_reason: true },
        })
    )
        .map((card) => card.granted_reason)
        .sort();

// A grid with `books` cells read and one more completed with a joker.
async function readerOf(books: number) {
    const user = await createTestUser();
    const { userBingoId } = await createTestBingo(user.id, { gridSize: 24 });
    const theme_id = await createTestTheme();
    await prisma.userBingoCell.createMany({
        data: Array.from({ length: books + 1 }, (_, position) => ({
            user_bingo_id: userBingoId,
            theme_id,
            position,
            completed: true,
            ...(position < books
                ? { book_title: "Lu" }
                : { completion_source: "joker" }),
        })),
    });
    return user.id;
}

describe("grantSwapCards", () => {
    it("writes nothing on a dry run", async () => {
        await ensureCardCatalogue();
        const user = await readerOf(15);

        const counts = await grantSwapCards(prisma, true);

        expect(counts.starting).toBeGreaterThanOrEqual(1);
        expect(counts.milestones).toBeGreaterThanOrEqual(1);
        expect(await swapReasons(user)).toEqual([]);
    });

    it("grants the starting card and the milestones crossed, jokers aside, once", async () => {
        await ensureCardCatalogue();
        const [below, reached] = [await readerOf(14), await readerOf(15)];

        await grantSwapCards(prisma, false);
        await grantSwapCards(prisma, false);
        // The API recognises them when the next cell is completed.
        await awardMilestoneCards(prisma, reached, 15);

        expect(await swapReasons(below)).toEqual(["starting_swap"]);
        expect(await swapReasons(reached)).toEqual([
            "starting_swap",
            "swap_books_15",
        ]);
    });
});
