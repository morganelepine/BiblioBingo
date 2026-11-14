import type { Prisma } from "../generated/prisma/client.js";

// Serialises one user's grid changes, inside the caller's transaction:
// the profile row lock makes a concurrent second change wait, then see the first
// one's result (grid already added, main grid already renewed…).
// Returns the main grid as of after the wait, or null without a profile.
export async function lockProfile(
    tx: Prisma.TransactionClient,
    userId: string,
): Promise<{ main_user_bingo_id: string | null } | null> {
    const [profile] = await tx.$queryRaw<
        { main_user_bingo_id: string | null }[]
    >`
        SELECT main_user_bingo_id FROM profiles WHERE id = ${userId}::uuid FOR UPDATE`;
    return profile ?? null;
}
