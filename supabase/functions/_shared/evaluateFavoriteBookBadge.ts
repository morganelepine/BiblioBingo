import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardBadgesForMetric } from "./awardBadgesForMetric.ts";
import type { Badge } from "./types.ts";

async function hasFavoriteBookSet(
    db: SupabaseClient,
    userId: string,
): Promise<boolean> {
    const { data, error } = await db
        .from("profiles")
        .select("favorite_book_title")
        .eq("id", userId)
        .not("favorite_book_title", "is", null)
        .maybeSingle();
    if (error) throw error;
    return data !== null;
}

// Checks if the user has set a favorite book and awards badges accordingly
export async function evaluateFavoriteBookBadge(
    db: SupabaseClient,
    userId: string,
): Promise<Badge[]> {
    if (!(await hasFavoriteBookSet(db, userId))) return [];
    return awardBadgesForMetric(db, userId, "favorite_book_set");
}
