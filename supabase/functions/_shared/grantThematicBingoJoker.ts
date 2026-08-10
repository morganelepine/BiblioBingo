import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Grants a one-shot Joker for a newly-added thematic grid (grid_size !== 3).
// Tied to the *template*, not the grid instance:
// granted_reason records 'thematic_bingo:<template_id>',
// so deleting a thematic grid and re-adding the same template is a no-op
// rather than farming another Joker.
export async function grantThematicBingoJoker(
    db: SupabaseClient,
    userId: string,
    userBingoId: string,
): Promise<void> {
    const { data: bingo, error: bingoError } = await db
        .from("user_bingos")
        .select("grid_size, template_id, bingo_templates!inner(kind)")
        .eq("id", userBingoId)
        .eq("user_id", userId)
        .eq("bingo_templates.kind", "thematic")
        .maybeSingle();
    if (bingoError) throw bingoError;
    if (!bingo) throw new Error("Thematic bingo not found or not yours");

    if (bingo.grid_size === 3) return;

    const reason = `thematic_bingo:${bingo.template_id}`;

    const { data: existing, error: existingError } = await db
        .from("user_cards")
        .select("id")
        .eq("user_id", userId)
        .eq("granted_reason", reason)
        .limit(1);
    if (existingError) throw existingError;
    if ((existing ?? []).length > 0) return;

    const { data: jokerType, error: jokerTypeError } = await db
        .from("cards")
        .select("id")
        .eq("code", "joker")
        .single();
    if (jokerTypeError) throw jokerTypeError;

    const { error: insertError } = await db.from("user_cards").insert({
        user_id: userId,
        card_type_id: jokerType.id,
        granted_reason: reason,
    });
    if (insertError) throw insertError;
}
