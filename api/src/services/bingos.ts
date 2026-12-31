import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

// A cell row as its owner sees it. Friends get the same minus book_note (private).
export const OWN_CELL_SELECT = {
    id: true,
    user_bingo_id: true,
    position: true,
    theme_id: true,
    completed: true,
    completion_source: true,
    book_id: true,
    book_title: true,
    book_author: true,
    book_rating: true,
    book_note: true,
    cover_url: true,
    read_at: true,
    suggested_book_id: true,
    suggested_book_title: true,
    suggested_book_author: true,
    suggested_cover_url: true,
    updated_at: true,
} as const satisfies Prisma.UserBingoCellSelect;

const { book_note: _private, ...FRIEND_CELL_SELECT } = OWN_CELL_SELECT;

const bingoSelect = (cellSelect: Prisma.UserBingoCellSelect) =>
    ({
        id: true,
        user_id: true,
        template_id: true,
        title: true,
        grid_size: true,
        extended_until: true,
        created_at: true,
        updated_at: true,
        template: {
            select: {
                kind: true,
                valid_from: true,
                valid_until: true,
                cells: {
                    orderBy: { position: "asc" },
                    select: { position: true, theme_id: true, theme: true },
                },
            },
        },
        cells: { select: cellSelect },
        theme_swaps: { select: { position: true, theme_id: true, theme: true } },
    }) satisfies Prisma.UserBingoSelect;

// Today at 00:00 UTC, what a `date` column compares against.
export function startOfTodayUtc(now = new Date()): Date {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

// A "late" card's extension overrides the template's end date for this grid only.
// A custom grid without an end date never expires.
export function isExpired(bingo: {
    extended_until: Date | null;
    template: { valid_until: Date | null };
}): boolean {
    const until = bingo.extended_until ?? bingo.template.valid_until;
    return until !== null && until < startOfTodayUtc();
}

// Unarchived grids, oldest first, each with one cell per template position:
// the template's theme (or the one swapped in by the user), merged with the user's row for it when there is one
// (rows only exist once a cell is completed or holds a suggestion; id is null otherwise).
export async function listBingos(db: Db, userId: string, viewer: "owner" | "friend") {
    const rows = await db.userBingo.findMany({
        where: { user_id: userId, is_archived: false },
        orderBy: { created_at: "asc" },
        select: bingoSelect(viewer === "owner" ? OWN_CELL_SELECT : FRIEND_CELL_SELECT),
    });

    return rows.map(({ template, cells, theme_swaps, ...bingo }) => {
        const swaps = new Map(theme_swaps.map((swap) => [swap.position, swap]));
        const userCells = new Map(cells.map((cell) => [cell.position, cell]));
        return {
            ...bingo,
            kind: template.kind,
            valid_from: template.valid_from,
            valid_until: bingo.extended_until ?? template.valid_until,
            cells: template.cells.map(({ position, theme_id, theme }) => ({
                id: null,
                user_bingo_id: bingo.id,
                completed: false,
                ...userCells.get(position),
                position,
                theme_id: swaps.get(position)?.theme_id ?? theme_id,
                theme: swaps.get(position)?.theme ?? theme,
            })),
        };
    });
}
