import type { Db } from "../db/prisma.js";

// Deletes the account and everything tied to it. The users row cascades to
// sessions, accounts, profile (and friendships through it), grids (and their
// cells), library books, badges and cards; templates published by an admin keep
// existing without a creator, whereas the user's custom ones go first, while
// they can still be told apart, after the grids that block them. What isn't linked by a foreign key goes here too:
// pending password-reset tokens and the user's rate-limit counters.
export async function deleteAccount(db: Db, userId: string): Promise<void> {
    await db.$transaction([
        db.verification.deleteMany({ where: { value: userId } }),
        db.rateLimit.deleteMany({ where: { key: { endsWith: `:${userId}` } } }),
        db.userBingo.deleteMany({
            where: { user_id: userId, template: { kind: "custom" } },
        }),
        db.bingoTemplate.deleteMany({
            where: { created_by: userId, kind: "custom" },
        }),
        db.user.delete({ where: { id: userId } }),
    ]);
}
