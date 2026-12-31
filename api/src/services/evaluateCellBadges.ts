import type { Db } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { awardBadges, type Badge } from "./badges.js";
import { awardMilestoneCards } from "./milestoneCards.js";

type Counters = {
    books_read_count: number;
    cover_theme_completions: number;
    title_theme_completions: number;
    completed_bingos_count: number;
    grid_categories_covered: number;
    grid_distinct_authors: number;
};

// Every counter, recomputed from scratch in one round trip.
// "Books read" = completed cells with a book (not joker completions), across all grids.
// The grid_* counters only look at the evaluated cell's grid.
// A grid is complete once its completed cells reach its grid_size
// (same rule as isBingoComplete() in the app's lib/bingo.ts).
// Custom grids don't count as completed: a 3-cell one would be too easy.
async function getCounters(
    db: Db,
    userId: string,
    userBingoId: string,
): Promise<Counters> {
    const [counters] = await db.$queryRaw<Counters[]>`
        WITH read_cells AS (
            SELECT t.category
            FROM user_bingo_cells c
            JOIN user_bingos b ON b.id = c.user_bingo_id
            JOIN themes t ON t.id = c.theme_id
            WHERE b.user_id = ${userId}::uuid AND c.completed AND c.book_title IS NOT NULL
        ),
        grid_cells AS (
            SELECT t.category, c.book_author
            FROM user_bingo_cells c
            JOIN themes t ON t.id = c.theme_id
            WHERE c.user_bingo_id = ${userBingoId}::uuid AND c.completed
        )
        SELECT
            (SELECT count(*) FROM read_cells)::int AS books_read_count,
            (SELECT count(*) FROM read_cells WHERE category = 'cover')::int AS cover_theme_completions,
            (SELECT count(*) FROM read_cells WHERE category = 'title')::int AS title_theme_completions,
            (SELECT count(*) FROM user_bingos b
                JOIN bingo_templates bt ON bt.id = b.template_id
                WHERE b.user_id = ${userId}::uuid
                AND bt.kind <> 'custom'
                AND b.grid_size = (SELECT count(*) FROM user_bingo_cells c
                                   WHERE c.user_bingo_id = b.id AND c.completed)
            )::int AS completed_bingos_count,
            (SELECT count(DISTINCT category) FROM grid_cells)::int AS grid_categories_covered,
            (SELECT count(DISTINCT book_author) FROM grid_cells)::int AS grid_distinct_authors`;
    return counters!;
}

// After a cell changed: awards the badges and milestone cards the caller now reaches,
// and returns the newly earned badges (milestone cards are not reported: the app refreshes its cards anyway).
// 404 for a cell that doesn't exist or isn't the caller's, without telling which.
export async function evaluateCellBadges(
    db: Db,
    cellId: string,
    callerId: string,
): Promise<Badge[]> {
    const cell = await db.userBingoCell.findUnique({
        where: { id: cellId },
        select: {
            user_bingo: {
                select: {
                    id: true,
                    user_id: true,
                    main_of: { select: { id: true } },
                },
            },
        },
    });
    if (cell?.user_bingo.user_id !== callerId) {
        throw new HttpError(404, "Not found");
    }
    const bingo = cell.user_bingo;

    const counters = await getCounters(db, callerId, bingo.id);
    // "Caméléon" (categories covered) only counts on the main grid.
    const { grid_categories_covered, ...values } = counters;

    const [badges] = await Promise.all([
        awardBadges(db, callerId, {
            ...values,
            ...(bingo.main_of && { grid_categories_covered }),
        }),
        awardMilestoneCards(db, callerId, counters.books_read_count),
    ]);
    return badges;
}
