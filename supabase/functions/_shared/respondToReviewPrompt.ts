import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Records the user's response to the review prompt.
// Grants a Joker only for liked=true.
// `feedback` is only ever meaningful on the 👎 branch (see ReviewPromptModal).
export async function respondToReviewPrompt(
    db: SupabaseClient,
    userId: string,
    liked: boolean,
    feedback: string | null,
): Promise<void> {
    const { data: updated, error: updateError } = await db
        .from("profiles")
        .update({
            review_prompt_responded_at: new Date().toISOString(),
            review_prompt_liked: liked,
            review_prompt_feedback: feedback?.trim() || null,
        })
        .eq("id", userId)
        .is("review_prompt_responded_at", null)
        .select("id");
    if (updateError) throw updateError;
    if ((updated ?? []).length === 0) return;

    if (!liked) return;

    const { data: jokerType, error: jokerTypeError } = await db
        .from("cards")
        .select("id")
        .eq("code", "joker")
        .single();
    if (jokerTypeError) throw jokerTypeError;

    const { error: insertError } = await db.from("user_cards").insert({
        user_id: userId,
        card_type_id: jokerType.id,
        granted_reason: "review_prompt",
    });
    if (insertError) throw insertError;
}
