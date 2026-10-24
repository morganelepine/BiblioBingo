import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Grants the starting cards a new user begins with:
// one Joker, one Reco, one Grid, one Late and one Flashback.
const STARTING_CARDS = [
    { code: "joker", reason: "starting_joker" },
    { code: "reco", reason: "starting_reco" },
    { code: "grid", reason: "starting_grid" },
    { code: "late", reason: "starting_late" },
    { code: "flashback", reason: "starting_flashback" },
] as const;

const POSTGRES_UNIQUE_VIOLATION = "23505";

export async function grantStartingCards(
    db: SupabaseClient,
    userId: string,
): Promise<void> {
    const { data: cardTypes, error: cardTypesError } = await db
        .from("cards")
        .select("id, code")
        .in(
            "code",
            STARTING_CARDS.map((card) => card.code),
        );
    if (cardTypesError) throw cardTypesError;

    for (const { code, reason } of STARTING_CARDS) {
        const cardType = (cardTypes ?? []).find((c) => c.code === code);
        if (!cardType) continue;

        const { error: insertError } = await db.from("user_cards").insert({
            user_id: userId,
            card_type_id: cardType.id,
            granted_reason: reason,
        });
        if (insertError && insertError.code !== POSTGRES_UNIQUE_VIOLATION) {
            throw insertError;
        }
    }
}
