import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardMilestoneCards } from "./awardMilestoneCards.ts";

// One "late" (retardataire) card per reading milestone.
// On top of the one granted at signup (see grantStartingCards.ts).
const LATE_BOOK_MILESTONES = [25, 90, 160, 230] as const;

export function awardLateMilestones(
    db: SupabaseClient,
    userId: string,
    booksReadCount: number,
): Promise<void> {
    return awardMilestoneCards(db, userId, booksReadCount, {
        cardTypeCode: "late",
        milestones: LATE_BOOK_MILESTONES,
        reasonPrefix: "late_books_",
    });
}
