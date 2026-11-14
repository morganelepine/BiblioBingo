import type { Db } from "../db/prisma.js";

// Deletes the account and everything tied to it. The users row cascades to
// sessions, accounts, profile (and friendships through it), grids (and their
// cells), library books, badges and cards; templates the user created keep
// existing without a creator. What isn't linked by a foreign key goes here too:
// pending password-reset tokens and the user's rate-limit counters.
export async function deleteAccount(db: Db, userId: string): Promise<void> {
    await db.$transaction([
        db.verification.deleteMany({ where: { value: userId } }),
        db.rateLimit.deleteMany({ where: { key: { endsWith: `:${userId}` } } }),
        db.user.delete({ where: { id: userId } }),
    ]);
}
