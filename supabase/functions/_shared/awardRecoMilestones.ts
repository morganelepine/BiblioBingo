import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardMilestoneCards } from "./awardMilestoneCards.ts";

// One Reco per reading milestone.
// On top of the one granted at signup (see grantStartingCards.ts).
const RECO_BOOK_MILESTONES = [40, 90, 130, 170, 200] as const;

export function awardRecoMilestones(
    db: SupabaseClient,
    userId: string,
    booksReadCount: number,
): Promise<void> {
    return awardMilestoneCards(db, userId, booksReadCount, {
        cardTypeCode: "reco",
        milestones: RECO_BOOK_MILESTONES,
        reasonPrefix: "reco_books_",
    });
}
