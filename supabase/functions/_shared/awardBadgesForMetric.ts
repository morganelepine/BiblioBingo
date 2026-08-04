import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { Badge, BadgeCriteria } from "./types.ts";

// Returns true if the given value meets the badge criteria
// (or if the criteria has no threshold)
function isEligible(
    criteria: BadgeCriteria,
    value: number | undefined,
): boolean {
    if (!("threshold" in criteria)) return true;
    return value !== undefined && value >= criteria.threshold;
}

// Returns all badges for the given metric,
// regardless of whether the user is eligible
async function getBadgesForMetric(
    db: SupabaseClient,
    metric: BadgeCriteria["metric"],
): Promise<Badge[]> {
    const { data, error } = await db
        .from("badges")
        .select("id, code, label, description, icon, criteria")
        .filter("criteria->>metric", "eq", metric);
    if (error) throw error;
    return (data ?? []) as Badge[];
}

// Inserts rows into user_badges for the given badge IDs, ignoring duplicates
async function awardBadges(
    db: SupabaseClient,
    userId: string,
    badgeIds: string[],
): Promise<Badge[]> {
    if (badgeIds.length === 0) return [];

    const { data: inserted, error: upsertError } = await db
        .from("user_badges")
        .upsert(
            badgeIds.map((badgeId) => ({ user_id: userId, badge_id: badgeId })),
            { onConflict: "user_id,badge_id", ignoreDuplicates: true },
        )
        .select("badge_id");
    if (upsertError) throw upsertError;

    const awardedIds = (inserted ?? []).map((row) => row.badge_id as string);
    if (awardedIds.length === 0) return [];

    const { data: badges, error: badgesError } = await db
        .from("badges")
        .select("id, code, label, description, icon, criteria")
        .in("id", awardedIds);
    if (badgesError) throw badgesError;
    return (badges ?? []) as Badge[];
}

// Awards badges for the given metric and value,
// returning the newly awarded badges
export async function awardBadgesForMetric(
    db: SupabaseClient,
    userId: string,
    metric: BadgeCriteria["metric"],
    value?: number,
): Promise<Badge[]> {
    const candidates = await getBadgesForMetric(db, metric);
    const eligibleIds = candidates
        .filter((badge) => isEligible(badge.criteria, value))
        .map((badge) => badge.id);
    if (eligibleIds.length === 0) return [];
    return awardBadges(db, userId, eligibleIds);
}
