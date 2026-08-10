import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Tops up cards for the user's main grid size tier:
// 1 Joker at 24+, 1 Joker + 1 Reco at 48+.
// Re-running after a later upgrade only tops up the difference, never stacks duplicates.
async function topUpCardTier(
    db: SupabaseClient,
    userId: string,
    cardCode: string,
    target: number,
): Promise<void> {
    if (target <= 0) return;

    const { data: cardType, error: cardTypeError } = await db
        .from("cards")
        .select("id")
        .eq("code", cardCode)
        .single();
    if (cardTypeError) throw cardTypeError;

    const { count, error: countError } = await db
        .from("user_cards")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("card_type_id", cardType.id)
        .eq("granted_reason", "main_grid_tier");
    if (countError) throw countError;

    const shortfall = target - (count ?? 0);
    if (shortfall <= 0) return;

    const { error: insertError } = await db.from("user_cards").insert(
        Array.from({ length: shortfall }, () => ({
            user_id: userId,
            card_type_id: cardType.id,
            granted_reason: "main_grid_tier",
        })),
    );
    if (insertError) throw insertError;
}

export async function grantMainGridTierCards(
    db: SupabaseClient,
    userId: string,
): Promise<void> {
    const { data: mainBingo, error: mainBingoError } = await db
        .from("user_bingos")
        .select("grid_size")
        .eq("user_id", userId)
        .eq("is_main", true)
        .maybeSingle();
    if (mainBingoError) throw mainBingoError;

    // No main grid found (shouldn't happen — handle_new_user always creates one)
    // is treated the same as the SQL version:
    // targets fall through to 0 rather than raising.
    const gridSize = mainBingo?.grid_size ?? 0;
    const jokerTarget = gridSize >= 24 ? 1 : 0;
    const recoTarget = gridSize >= 48 ? 1 : 0;

    await topUpCardTier(db, userId, "joker", jokerTarget);
    await topUpCardTier(db, userId, "reco", recoTarget);
}
