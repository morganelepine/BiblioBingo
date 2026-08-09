import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

type MilestoneOptions = {
    cardTypeCode: string;
    milestones: readonly number[];
    reasonPrefix: string;
};

// Grants one card of `cardTypeCode` for every milestone in `milestones`
// that `value` has crossed but this user hasn't already been granted a card for
// (tracked via a granted_reason of `${reasonPrefix}${milestone}`).
// Shared engine behind awardJokerMilestones.ts and awardRecoMilestones.ts,
// which each just supply their own card type, ladder and reason prefix.
export async function awardMilestoneCards(
    db: SupabaseClient,
    userId: string,
    value: number,
    { cardTypeCode, milestones, reasonPrefix }: MilestoneOptions,
): Promise<void> {
    // Find all milestones that have been crossed by this value
    const crossed = milestones.filter((milestone) => value >= milestone);
    if (crossed.length === 0) return;

    // Find all milestones that have already been granted to this user
    const reasons = crossed.map((milestone) => `${reasonPrefix}${milestone}`);

    // Find all milestones that have been crossed but not yet granted
    const { data: alreadyGranted, error: grantedError } = await db
        .from("user_cards")
        .select("granted_reason")
        .eq("user_id", userId)
        .in("granted_reason", reasons);
    if (grantedError) throw grantedError;

    // Find all milestones that have been crossed but not yet granted
    const grantedReasons = new Set(
        (alreadyGranted ?? []).map(
            (row: { granted_reason: string }) => row.granted_reason,
        ),
    );
    const toGrant = reasons.filter((reason) => !grantedReasons.has(reason));
    if (toGrant.length === 0) return;

    // Get the card type ID for the given card type code
    const { data: cardType, error: cardTypeError } = await db
        .from("card_types")
        .select("id")
        .eq("code", cardTypeCode)
        .single();
    if (cardTypeError) throw cardTypeError;

    // Insert a new row into user_cards for each milestone that needs to be granted
    const { error: insertError } = await db.from("user_cards").insert(
        toGrant.map((reason) => ({
            user_id: userId,
            card_type_id: cardType.id as string,
            granted_reason: reason,
        })),
    );
    if (insertError) throw insertError;
}
