import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardMilestoneCards } from "./awardMilestoneCards.ts";

// One "grid" (avant-première) card per reading milestone.
// On top of the one granted at signup (see grantStartingCards.ts).
const GRID_BOOK_MILESTONES = [5, 40, 120, 180, 250] as const;

export function awardGridMilestones(
    db: SupabaseClient,
    userId: string,
    booksReadCount: number,
): Promise<void> {
    return awardMilestoneCards(db, userId, booksReadCount, {
        cardTypeCode: "grid",
        milestones: GRID_BOOK_MILESTONES,
        reasonPrefix: "grid_books_",
    });
}
