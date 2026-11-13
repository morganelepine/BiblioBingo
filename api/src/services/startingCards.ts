import type { Db } from "../db/prisma.js";

// One of each card type a new account starts with.
const STARTING_CARDS = [
    { code: "grid", reason: "starting_grid" },
    { code: "joker", reason: "starting_joker" },
    // { code: "swap", reason: "starting_swap" }, // not published yet
    { code: "flashback", reason: "starting_flashback" },
    { code: "late", reason: "starting_late" },
    { code: "reco", reason: "starting_reco" },
] as const;

// Runs at sign-up (auth hook), so it never blocks an account over the catalogue:
// a card type missing from it is skipped. Idempotent through the
// (user_id, granted_reason, card_type_id) unique index.
export async function grantStartingCards(
    db: Db,
    userId: string,
): Promise<void> {
    const cards = await db.card.findMany({
        where: { code: { in: STARTING_CARDS.map((card) => card.code) } },
        select: { id: true, code: true },
    });
    const cardIds = new Map(cards.map((card) => [card.code, card.id]));

    await db.userCard.createMany({
        data: STARTING_CARDS.filter(({ code }) => cardIds.has(code)).map(
            ({ code, reason }) => ({
                user_id: userId,
                card_type_id: cardIds.get(code)!,
                granted_reason: reason,
            }),
        ),
        skipDuplicates: true,
    });
}
