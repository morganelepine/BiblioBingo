import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardMilestoneCards } from "./awardMilestoneCards.ts";

// One Joker per reading milestone
// On top of the one granted at signup (see grantStartingCards.ts).
const JOKER_BOOK_MILESTONES = [20, 60, 100, 140, 180] as const;

export function awardJokerMilestones(
    db: SupabaseClient,
    userId: string,
    booksReadCount: number,
): Promise<void> {
    return awardMilestoneCards(db, userId, booksReadCount, {
        cardTypeCode: "joker",
        milestones: JOKER_BOOK_MILESTONES,
        reasonPrefix: "joker_books_",
    });
}
