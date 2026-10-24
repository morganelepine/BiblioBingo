import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Thrown for every rejection the caller should surface as a 4xx with a
// specific message, as opposed to an unexpected error (see index.ts).
export class PlayFlashbackCardError extends Error {}

type UserBookRow = {
    user_id: string;
    status: string;
    read_at: string | null;
};

type UserBingoRow = {
    user_id: string;
    template_id: string;
    extended_until: string | null;
    bingo_templates: { valid_from: string; valid_until: string } | null;
};

export type PlayFlashbackCardInput = {
    userBookId: string;
    userBingoId: string;
    position: number;
};

// yyyy-mm-dd in the server's clock,
// comparable lexicographically against the `date` columns below.
function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

export async function playFlashbackCard(
    db: SupabaseClient,
    userId: string,
    { userBookId, userBingoId, position }: PlayFlashbackCardInput,
): Promise<string> {
    const { data: bookData, error: bookError } = await db
        .from("user_books")
        .select("user_id, status, read_at")
        .eq("id", userBookId)
        .maybeSingle();
    if (bookError) throw bookError;

    const book = bookData as UserBookRow | null;
    if (!book || book.user_id !== userId) {
        throw new PlayFlashbackCardError("Book not found");
    }
    if (book.status !== "read" || !book.read_at) {
        throw new PlayFlashbackCardError("Only read books can be placed");
    }

    const { data: bingoData, error: bingoError } = await db
        .from("user_bingos")
        .select(
            "user_id, template_id, extended_until, bingo_templates(valid_from, valid_until)",
        )
        .eq("id", userBingoId)
        .maybeSingle();
    if (bingoError) throw bingoError;

    const bingo = bingoData as unknown as UserBingoRow | null;
    if (!bingo || bingo.user_id !== userId || !bingo.bingo_templates) {
        throw new PlayFlashbackCardError("Grid not found");
    }

    const validFrom = bingo.bingo_templates.valid_from;
    const validUntil =
        bingo.extended_until ?? bingo.bingo_templates.valid_until;
    if (validUntil < todayIso()) {
        throw new PlayFlashbackCardError("This grid has expired");
    }

    // UTC calendar date, while the app compares in the device's timezone:
    // a book read near midnight can be judged differently here, which at
    // worst refuses the card without spending it.
    const readOn = book.read_at.slice(0, 10);
    if (readOn >= validFrom && readOn <= validUntil) {
        throw new PlayFlashbackCardError(
            "This book was read within the grid's dates",
        );
    }

    const { data: templateCell, error: templateCellError } = await db
        .from("bingo_template_cells")
        .select("theme_id")
        .eq("template_id", bingo.template_id)
        .eq("position", position)
        .maybeSingle();
    if (templateCellError) throw templateCellError;
    if (!templateCell) {
        throw new PlayFlashbackCardError("Case not found");
    }

    const { data: existingCell, error: existingCellError } = await db
        .from("user_bingo_cells")
        .select("completed")
        .eq("user_bingo_id", userBingoId)
        .eq("position", position)
        .maybeSingle();
    if (existingCellError) throw existingCellError;
    if (existingCell?.completed) {
        throw new PlayFlashbackCardError("This case is already completed");
    }

    const { data: cellId, error: playError } = await db.rpc(
        "play_flashback_card",
        {
            p_user_id: userId,
            p_user_book_id: userBookId,
            p_user_bingo_id: userBingoId,
            p_position: position,
            p_theme_id: templateCell.theme_id,
        },
    );
    if (playError) {
        if (playError.message.includes("No flashback card available")) {
            throw new PlayFlashbackCardError("No flashback card available");
        }
        throw playError;
    }

    return cellId as string;
}
