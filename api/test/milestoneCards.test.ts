import { describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma.js";
import {
    awardMilestoneCards,
    BOOK_MILESTONES,
    milestoneReason,
} from "../src/services/milestoneCards.js";
import { createTestUser, ensureCardCatalogue } from "./fixtures.js";

async function grantedReasons(userId: string): Promise<string[]> {
    const cards = await prisma.userCard.findMany({
        where: { user_id: userId },
        select: { granted_reason: true },
    });
    return cards.map((card) => card.granted_reason ?? "").sort();
}

describe("awardMilestoneCards", () => {
    it("grants nothing below the first milestone", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        await awardMilestoneCards(prisma, user.id, 4);
        expect(await grantedReasons(user.id)).toEqual([]);
    });

    it("grants every milestone crossed, of every card type, not the ones above", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        await awardMilestoneCards(prisma, user.id, 129);
        expect(await grantedReasons(user.id)).toEqual(
            [
                "joker_books_10", "joker_books_60",
                "swap_books_15", "swap_books_70",
                "reco_books_30", "reco_books_110",
                "grid_books_5", "grid_books_40", "grid_books_120",
                "late_books_25", "late_books_90",
                "flashback_books_20", "flashback_books_80",
            ].sort(),
        );
    });

    it("grants the right card type for each milestone", async () => {
        const cards = await ensureCardCatalogue();
        const user = await createTestUser();
        await awardMilestoneCards(prisma, user.id, 10);

        const joker = await prisma.userCard.findFirstOrThrow({
            where: { user_id: user.id, granted_reason: milestoneReason("joker", 10) },
        });
        expect(joker).toMatchObject({ card_type_id: cards.joker, status: "available" });
    });

    it("never grants a milestone twice, across calls", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        await awardMilestoneCards(prisma, user.id, 10);
        await awardMilestoneCards(prisma, user.id, 10);
        await awardMilestoneCards(prisma, user.id, 60);

        const reasons = await grantedReasons(user.id);
        expect(reasons.filter((reason) => reason.startsWith("joker_"))).toEqual([
            "joker_books_10",
            "joker_books_60",
        ]);
        expect(new Set(reasons).size).toBe(reasons.length);
    });

    it("grants every milestone of every ladder at the top", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();
        const all = Object.values(BOOK_MILESTONES).flat();
        await awardMilestoneCards(prisma, user.id, Math.max(...all));
        const total = all.length;
        expect(await grantedReasons(user.id)).toHaveLength(total);
    });
});
