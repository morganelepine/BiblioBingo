import type { Db } from "../../src/db/prisma.js";
import {
    BOOK_MILESTONES,
    milestoneReason,
} from "../../src/services/milestoneCards.js";

// The "swap" cards each account would have by now, had the card always existed:
// the starting one, and one per book milestone already crossed.
// Returns how many were missing; `dryRun` only counts them.
export async function grantSwapCards(db: Db, dryRun: boolean) {
    const card = await db.card.findUniqueOrThrow({
        where: { code: "swap" },
        select: { id: true },
    });
    const users = await db.user.findMany({
        select: {
            id: true,
            user_cards: {
                where: { card_type_id: card.id },
                select: { granted_reason: true },
            },
        },
    });
    // Same count as evaluateCellBadges: jokers aren't books.
    const counts = await db.$queryRaw<{ user_id: string; books: number }[]>`
        SELECT b.user_id, count(*)::int AS books
        FROM user_bingo_cells c
        JOIN user_bingos b ON b.id = c.user_bingo_id
        WHERE c.completed AND c.book_title IS NOT NULL
        GROUP BY b.user_id`;
    const booksByUser = new Map(counts.map((row) => [row.user_id, row.books]));

    const missing = users.flatMap((user) => {
        const books = booksByUser.get(user.id) ?? 0;
        const owned = new Set(user.user_cards.map((c) => c.granted_reason));
        return [
            "starting_swap",
            ...BOOK_MILESTONES.swap
                .filter((milestone) => books >= milestone)
                .map((milestone) => milestoneReason("swap", milestone)),
        ]
            .filter((reason) => !owned.has(reason))
            .map((granted_reason) => ({
                user_id: user.id,
                card_type_id: card.id,
                granted_reason,
            }));
    });

    if (!dryRun) {
        await db.userCard.createMany({ data: missing, skipDuplicates: true });
    }
    const starting = missing.filter(
        (grant) => grant.granted_reason === "starting_swap",
    ).length;
    return { starting, milestones: missing.length - starting };
}
