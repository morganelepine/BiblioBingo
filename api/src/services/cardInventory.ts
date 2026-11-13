import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";

type Tx = Prisma.TransactionClient;

type CardUse = {
    used_on_grid_id?: string;
    used_on_theme_id?: string;
    used_on_user_bingo_cell_id?: string;
};

// Spends the caller's oldest available card of a type, inside the caller's transaction.
// The row lock (SKIP LOCKED) means two concurrent spends never take the same card:
// the second one takes the next card, or gets the 409.
export async function spendCard(
    tx: Tx,
    userId: string,
    code: string,
    use: CardUse,
): Promise<string> {
    const [card] = await tx.$queryRaw<{ id: string }[]>`
        SELECT uc.id
        FROM user_cards uc
        JOIN cards c ON c.id = uc.card_type_id
        WHERE uc.user_id = ${userId}::uuid AND c.code = ${code} AND uc.status = 'available'
        ORDER BY uc.created_at
        LIMIT 1
        FOR UPDATE OF uc SKIP LOCKED`;
    if (!card) throw new HttpError(409, `No ${code} card available`);

    await tx.userCard.update({
        where: { id: card.id },
        data: { ...use, status: "used", used_at: new Date() },
    });
    return card.id;
}

// Grants one card of each code, once per reason:
// the (user_id, granted_reason, card_type_id) unique index
// makes a repeat a no-op, even under concurrent calls.
export async function grantCardsOnce(
    tx: Tx,
    userId: string,
    codes: readonly string[],
    reason: string,
): Promise<void> {
    if (codes.length === 0) return;
    const cards = await tx.card.findMany({
        where: { code: { in: [...codes] } },
        select: { id: true },
    });
    if (cards.length !== new Set(codes).size) {
        throw new Error(
            `Card types missing from the catalogue: ${codes.join(", ")}`,
        );
    }
    await tx.userCard.createMany({
        data: cards.map((card) => ({
            user_id: userId,
            card_type_id: card.id,
            granted_reason: reason,
        })),
        skipDuplicates: true,
    });
}
