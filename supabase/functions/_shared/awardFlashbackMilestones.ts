import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardMilestoneCards } from "./awardMilestoneCards.ts";

// One "flashback" card per reading milestone.
// On top of the one granted at signup (see grantStartingCards.ts).
const FLASHBACK_BOOK_MILESTONES = [20, 80, 150, 220] as const;

export function awardFlashbackMilestones(
    db: SupabaseClient,
    userId: string,
    booksReadCount: number,
): Promise<void> {
    return awardMilestoneCards(db, userId, booksReadCount, {
        cardTypeCode: "flashback",
        milestones: FLASHBACK_BOOK_MILESTONES,
        reasonPrefix: "flashback_books_",
    });
}
