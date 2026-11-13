import type { Db } from "../db/prisma.js";
import { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";
import { awardBadges, type Badge } from "./badges.js";

// What the app reads of its own profile.
// Never the reminder/feedback bookkeeping.
export const OWN_PROFILE_SELECT = {
    id: true,
    username: true,
    is_admin: true,
    main_grid_size: true,
    main_user_bingo_id: true,
    favorite_book_title: true,
    favorite_book_author: true,
    notifications_enabled: true,
    show_book_covers: true,
    review_prompt_responded_at: true,
    review_prompt_liked: true,
} as const satisfies Prisma.ProfileSelect;

// Fields the user may change themself; the route's zod schema guarantees nothing else
// (is_admin, review prompt, main grid, reminder date…) ever reaches this.
export type ProfileChanges = Pick<
    Prisma.ProfileUpdateInput,
    | "username"
    | "favorite_book_title"
    | "favorite_book_author"
    | "show_book_covers"
    | "notifications_enabled"
    | "expo_push_token"
>;

export async function updateOwnProfile(
    db: Db,
    userId: string,
    changes: ProfileChanges,
) {
    try {
        return await db.profile.update({
            where: { id: userId },
            data: changes,
            select: OWN_PROFILE_SELECT,
        });
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            throw new HttpError(409, "Username taken");
        }
        throw error;
    }
}

export async function evaluateFavoriteBookBadge(
    db: Db,
    userId: string,
): Promise<Badge[]> {
    const profile = await db.profile.findUnique({
        where: { id: userId },
        select: { favorite_book_title: true },
    });
    if (!profile?.favorite_book_title) return [];
    return awardBadges(db, userId, { favorite_book_set: 1 });
}

// Answered once per account; a later answer is ignored. Liking grants a Joker,
// in the same transaction as the answer so neither happens without the other.
export async function respondToReviewPrompt(
    db: Db,
    userId: string,
    liked: boolean,
    feedback: string | null,
): Promise<void> {
    await db.$transaction(async (tx) => {
        const { count } = await tx.profile.updateMany({
            where: { id: userId, review_prompt_responded_at: null },
            data: {
                review_prompt_responded_at: new Date(),
                review_prompt_liked: liked,
                review_prompt_feedback: feedback?.trim() || null,
            },
        });
        if (count === 0 || !liked) return;

        const joker = await tx.card.findUniqueOrThrow({
            where: { code: "joker" },
            select: { id: true },
        });
        await tx.userCard.create({
            data: {
                user_id: userId,
                card_type_id: joker.id,
                granted_reason: "review_prompt",
            },
        });
    });
}
