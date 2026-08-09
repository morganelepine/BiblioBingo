import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Grants the starting cards a new user begins with: one Joker and one Reco.
// Idempotent — if the user already has any card
// (e.g. a retried call, or SIGNED_IN firing again on a later login),
// this is a no-op rather than stacking up extras.
const STARTING_CARD_CODES = ["joker", "reco"] as const;

export async function grantStartingCards(
    db: SupabaseClient,
    userId: string,
): Promise<void> {
    const { data: existing, error: existingError } = await db
        .from("user_cards")
        .select("id")
        .eq("user_id", userId)
        .limit(1);
    if (existingError) throw existingError;
    if ((existing ?? []).length > 0) return;

    const { data: cardTypes, error: cardTypesError } = await db
        .from("card_types")
        .select("id")
        .in("code", STARTING_CARD_CODES);
    if (cardTypesError) throw cardTypesError;

    const { error: insertError } = await db.from("user_cards").insert(
        (cardTypes ?? []).map((cardType: { id: string }) => ({
            user_id: userId,
            card_type_id: cardType.id,
        })),
    );
    if (insertError) throw insertError;
}
