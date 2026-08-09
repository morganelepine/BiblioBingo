import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Grants the single Joker a new user starts with.
// Idempotent — if the user already has any card
// (e.g. a retried call, or SIGNED_IN firing again on a later login),
// this is a no-op rather than stacking up extra jokers.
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

    const { data: jokerType, error: jokerTypeError } = await db
        .from("card_types")
        .select("id")
        .eq("code", "joker")
        .single();
    if (jokerTypeError) throw jokerTypeError;

    const { error: insertError } = await db
        .from("user_cards")
        .insert({ user_id: userId, card_type_id: jokerType.id as string });
    if (insertError) throw insertError;
}
