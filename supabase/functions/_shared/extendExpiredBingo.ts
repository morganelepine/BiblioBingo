import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Thrown for every rejection the caller should surface as a 4xx with a
// specific message, as opposed to an unexpected error (see index.ts).
export class ExtendExpiredBingoError extends Error {}

type UserBingoRow = {
    id: string;
    user_id: string;
    template_id: string;
    extended_until: string | null;
    bingo_templates: { kind: string; valid_until: string } | null;
};

// yyyy-mm-dd in the server's clock,
// comparable lexicographically against the `date` columns below.
function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

// Same day next month, clamped to that month's last day (Jan 31 → Feb 28)
// rather than overflowing into the month after, like Postgres' `+ interval '1 month'`.
export function addOneMonth(isoDate: string): string {
    const [year, month, day] = isoDate.split("-").map(Number);
    const lastDayOfNextMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(day, lastDayOfNextMonth)))
        .toISOString()
        .slice(0, 10);
}

export async function extendExpiredBingo(
    db: SupabaseClient,
    userId: string,
    userBingoId: string,
): Promise<string> {
    const { data, error } = await db
        .from("user_bingos")
        .select(
            "id, user_id, template_id, extended_until, bingo_templates(kind, valid_until)",
        )
        .eq("id", userBingoId)
        .maybeSingle();
    if (error) throw error;

    const bingo = data as unknown as UserBingoRow | null;
    if (!bingo || bingo.user_id !== userId) {
        throw new ExtendExpiredBingoError("Grid not found");
    }
    if (bingo.bingo_templates?.kind !== "thematic") {
        throw new ExtendExpiredBingoError("Only thematic grids can be reopened");
    }

    const today = todayIso();
    if (bingo.bingo_templates.valid_until >= today) {
        throw new ExtendExpiredBingoError("This grid has not expired");
    }
    if (bingo.extended_until) {
        throw new ExtendExpiredBingoError("This grid was already reopened");
    }

    const extendedUntil = addOneMonth(today);
    const { error: extendError } = await db.rpc("extend_expired_bingo", {
        p_user_id: userId,
        p_user_bingo_id: userBingoId,
        p_template_id: bingo.template_id,
        p_extended_until: extendedUntil,
    });
    if (extendError) {
        if (extendError.message.includes("No late card available")) {
            throw new ExtendExpiredBingoError("No late card available");
        }
        throw extendError;
    }

    return extendedUntil;
}
