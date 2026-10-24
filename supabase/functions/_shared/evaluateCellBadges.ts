import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardBadgesForMetric } from "./awardBadgesForMetric.ts";
import { awardFlashbackMilestones } from "./awardFlashbackMilestones.ts";
import { awardGridMilestones } from "./awardGridMilestones.ts";
import { awardJokerMilestones } from "./awardJokerMilestones.ts";
import { awardLateMilestones } from "./awardLateMilestones.ts";
import { awardRecoMilestones } from "./awardRecoMilestones.ts";
import type { Badge } from "./types.ts";

interface CellContext {
    userId: string;
    userBingoId: string;
    isMain: boolean;
}

async function getCellContext(
    db: SupabaseClient,
    cellId: string,
): Promise<CellContext | null> {
    const { data, error } = await db
        .from("user_bingo_cells")
        .select("user_bingo_id, user_bingos(user_id, is_main)")
        .eq("id", cellId)
        .maybeSingle();
    if (error) throw error;
    if (!data) return null;

    const bingo = data.user_bingos as unknown as {
        user_id: string;
        is_main: boolean;
    };
    return {
        userId: bingo.user_id,
        userBingoId: data.user_bingo_id as string,
        isMain: bingo.is_main,
    };
}

interface BookCompletionCounts {
    booksReadCount: number;
    coverThemeCount: number;
    titleThemeCount: number;
}

// How many completed cells have a non-null `book_title`
// (and how many of those are in cover/title themes).
async function getBookCompletionCounts(
    db: SupabaseClient,
    userId: string,
): Promise<BookCompletionCounts> {
    const { data, error } = await db
        .from("user_bingo_cells")
        .select("themes!inner(category), user_bingos!inner(user_id)")
        .eq("user_bingos.user_id", userId)
        .eq("completed", true)
        .not("book_title", "is", null);
    if (error) throw error;

    const categories = (data ?? []).map(
        (row: { themes: unknown }) =>
            (row.themes as { category: string }).category,
    );

    return {
        booksReadCount: categories.length,
        coverThemeCount: categories.filter(
            (category: string) => category === "cover",
        ).length,
        titleThemeCount: categories.filter(
            (category: string) => category === "title",
        ).length,
    };
}

// "Caméléon" — unlike the metrics above (global, across every grid),
// this one only counts completed cells within one specific grid
async function getGridCategoriesCovered(
    db: SupabaseClient,
    userBingoId: string,
): Promise<number> {
    const { data, error } = await db
        .from("user_bingo_cells")
        .select("themes!inner(category)")
        .eq("user_bingo_id", userBingoId)
        .eq("completed", true);
    if (error) throw error;

    const categories = new Set(
        (data ?? []).map(
            (row: { themes: unknown }) =>
                (row.themes as { category: string }).category,
        ),
    );
    return categories.size;
}

// "Carnet d'adresses" — same grid-scoped idea,
// counting distinct `book_author` values instead of theme categories
async function getGridDistinctAuthors(
    db: SupabaseClient,
    userBingoId: string,
): Promise<number> {
    const { data, error } = await db
        .from("user_bingo_cells")
        .select("book_author")
        .eq("user_bingo_id", userBingoId)
        .eq("completed", true)
        .not("book_author", "is", null);
    if (error) throw error;

    const authors = new Set(
        (data ?? []).map(
            (row: { book_author: string }) => row.book_author as string,
        ),
    );
    return authors.size;
}

// "Bingo" / "Trilogie" / "Pentalogie" / "Décalogie"
// How many of the user's grids are entirely complete right now.
// Mirrors isBingoComplete() in APP/lib/bingo.ts: a grid counts as complete
// once its completed-cell count reaches its own grid_size.
async function getCompletedBingosCount(
    db: SupabaseClient,
    userId: string,
): Promise<number> {
    const { data: bingos, error } = await db
        .from("user_bingos")
        .select("id, grid_size")
        .eq("user_id", userId);
    if (error) throw error;
    if (!bingos || bingos.length === 0) return 0;

    const { data: completedCells, error: cellsError } = await db
        .from("user_bingo_cells")
        .select("user_bingo_id")
        .in(
            "user_bingo_id",
            bingos.map((bingo: { id: string }) => bingo.id),
        )
        .eq("completed", true);
    if (cellsError) throw cellsError;

    const completedCountByBingoId = new Map<string, number>();
    for (const cell of completedCells ?? []) {
        const userBingoId = cell.user_bingo_id as string;
        completedCountByBingoId.set(
            userBingoId,
            (completedCountByBingoId.get(userBingoId) ?? 0) + 1,
        );
    }

    return bingos.filter(
        (bingo: { id: string; grid_size: number | undefined }) =>
            completedCountByBingoId.get(bingo.id) === bingo.grid_size,
    ).length;
}

// Mirrors evaluate_cell_badges(p_cell_id): resolves the cell's owner and
// grid, only proceeds if the caller (verified JWT, never client-supplied)
// actually owns it, then recomputes all 6 counters from scratch and awards
// whatever's newly eligible for each. The counters are independent of each
// other, so they're computed in parallel rather than one after another —
// same for the awarding calls that follow.
export async function evaluateCellBadges(
    db: SupabaseClient,
    cellId: string,
    callerId: string,
): Promise<Badge[]> {
    const context = await getCellContext(db, cellId);
    if (context?.userId !== callerId) return [];

    const { userId, userBingoId, isMain } = context;

    const [
        bookCounts,
        gridCategoriesCovered,
        gridDistinctAuthors,
        completedBingosCount,
    ] = await Promise.all([
        getBookCompletionCounts(db, userId),
        isMain
            ? getGridCategoriesCovered(db, userBingoId)
            : Promise.resolve(null),
        getGridDistinctAuthors(db, userBingoId),
        getCompletedBingosCount(db, userId),
    ]);

    // Run alongside the badge-awarding calls below rather than inside
    // that Promise.all: they return void, not Badge[], so mixing them in
    // would break the awards.flat() result.
    const cardMilestones = Promise.all([
        awardJokerMilestones(db, userId, bookCounts.booksReadCount),
        awardRecoMilestones(db, userId, bookCounts.booksReadCount),
        awardGridMilestones(db, userId, bookCounts.booksReadCount),
        awardLateMilestones(db, userId, bookCounts.booksReadCount),
        awardFlashbackMilestones(db, userId, bookCounts.booksReadCount),
    ]);

    const awards = await Promise.all([
        awardBadgesForMetric(
            db,
            userId,
            "books_read_count",
            bookCounts.booksReadCount,
        ),
        awardBadgesForMetric(
            db,
            userId,
            "cover_theme_completions",
            bookCounts.coverThemeCount,
        ),
        awardBadgesForMetric(
            db,
            userId,
            "title_theme_completions",
            bookCounts.titleThemeCount,
        ),
        gridCategoriesCovered !== null
            ? awardBadgesForMetric(
                  db,
                  userId,
                  "grid_categories_covered",
                  gridCategoriesCovered,
              )
            : Promise.resolve([]),
        awardBadgesForMetric(
            db,
            userId,
            "grid_distinct_authors",
            gridDistinctAuthors,
        ),
        awardBadgesForMetric(
            db,
            userId,
            "completed_bingos_count",
            completedBingosCount,
        ),
    ]);

    await cardMilestones;

    return awards.flat();
}
