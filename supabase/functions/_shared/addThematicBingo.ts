import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { grantThematicBingoJoker } from "./grantThematicBingoJoker.ts";

// Thrown for every rejection the caller should surface as a 4xx with a
// specific message, as opposed to an unexpected error (see index.ts).
export class AddThematicBingoError extends Error {}

type Template = {
    id: string;
    title: string;
    grid_size: number;
    valid_from: string;
    valid_until: string;
};

// yyyy-mm-dd in the server's clock,
// comparable lexicographically against the `date` columns below.
function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

export async function addThematicBingo(
    db: SupabaseClient,
    userId: string,
    templateId: string,
    useGridCard: boolean, // avant-première card path
): Promise<string> {
    const { data: template, error: templateError } = await db
        .from("bingo_templates")
        .select("id, title, grid_size, valid_from, valid_until")
        .eq("id", templateId)
        .eq("kind", "thematic")
        .is("archived_at", null)
        .maybeSingle();
    if (templateError) throw templateError;
    if (!template) {
        throw new AddThematicBingoError("Template not found");
    }

    const t = template as Template;
    const today = todayIso();

    if (t.valid_until < today) {
        throw new AddThematicBingoError("This template has expired");
    }

    const isComingSoon = t.valid_from > today;
    if (isComingSoon && !useGridCard) {
        throw new AddThematicBingoError("This template is not available yet");
    }
    if (!isComingSoon && useGridCard) {
        throw new AddThematicBingoError(
            "This template is already available, no need to spend a card",
        );
    }

    const { data: existing, error: existingError } = await db
        .from("user_bingos")
        .select("id")
        .eq("user_id", userId)
        .eq("template_id", templateId)
        .maybeSingle();
    if (existingError) throw existingError;
    if (existing) {
        throw new AddThematicBingoError("This grid was already added");
    }

    const { data: bingoId, error: createError } = await db
        .rpc("create_thematic_bingo", {
            p_user_id: userId,
            p_template_id: templateId,
            p_title: t.title,
            p_grid_size: t.grid_size,
            p_use_grid_card: useGridCard,
        })
        .single();
    if (createError) {
        if (createError.message.includes("No grid card available")) {
            throw new AddThematicBingoError("No grid card available");
        }
        throw createError;
    }

    await grantThematicBingoJoker(db, userId, bingoId as string);

    return bingoId as string;
}
