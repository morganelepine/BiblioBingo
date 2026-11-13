import type { Db } from "../db/prisma.js";

// Books read at which one more card of each type is granted, on top of the
// starting cards. Ex awardJoker/Reco/Grid/Late/FlashbackMilestones.
export const BOOK_MILESTONES = {
    grid: [5, 40, 120, 180, 250],
    joker: [10, 60, 130, 190, 260],
    // swipe: [15, 70, 140, 210, 270], // not published yet
    flashback: [20, 80, 150, 220, 280],
    late: [25, 90, 160, 230, 300],
    reco: [30, 110, 170, 240, 310],
} as const satisfies Record<string, readonly number[]>;

type MilestoneCardCode = keyof typeof BOOK_MILESTONES;

// e.g. "joker_books_10".
export function milestoneReason(
    code: MilestoneCardCode,
    milestone: number,
): string {
    return `${code}_books_${milestone}`;
}

// Grants one card per milestone crossed by `booksReadCount`.
// Idempotent: the (user_id, granted_reason, card_type_id) unique index
// skips milestones already granted, including under concurrent calls.
export async function awardMilestoneCards(
    db: Db,
    userId: string,
    booksReadCount: number,
): Promise<void> {
    const crossed = Object.entries(BOOK_MILESTONES).flatMap(
        ([code, milestones]) =>
            milestones
                .filter((milestone) => booksReadCount >= milestone)
                .map((milestone) => ({
                    code,
                    reason: milestoneReason(
                        code as MilestoneCardCode,
                        milestone,
                    ),
                })),
    );
    if (crossed.length === 0) return;

    const codes = [...new Set(crossed.map((grant) => grant.code))];
    const cards = await db.card.findMany({
        where: { code: { in: codes } },
        select: { id: true, code: true },
    });
    const cardIds = new Map(cards.map((card) => [card.code, card.id]));
    const missing = codes.filter((code) => !cardIds.has(code));
    if (missing.length) {
        throw new Error(
            `Card types missing from the catalogue: ${missing.join(", ")}`,
        );
    }

    await db.userCard.createMany({
        data: crossed.map(({ code, reason }) => ({
            user_id: userId,
            card_type_id: cardIds.get(code)!,
            granted_reason: reason,
        })),
        skipDuplicates: true,
    });
}
