import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";
import { isExpired, OWN_CELL_SELECT } from "./bingos.js";
import { editionSnapshot, refreshDefaultBook } from "./bookCatalogue.js";
import { shareWorkReview, withWorkReview } from "./workReview.js";

type Tx = Prisma.TransactionClient;

export type Book = {
    book_id?: string | null;
    book_title: string;
    book_author?: string | null;
    book_rating?: number | Prisma.Decimal | null;
    book_note?: string | null;
    cover_url?: string | null;
    read_at?: Date | null;
    /** Only carried over from the library, never set by the client. */
    started_at?: Date | null;
};

export type Suggestion = {
    suggested_book_id?: string | null;
    suggested_book_title: string;
    suggested_book_author?: string | null;
    suggested_cover_url?: string | null;
};

// Cells and readings still keep title, author and cover in their own columns
// (the app and the badges read them). When they point to a catalogue edition,
// those columns mirror it, whatever the client sent.
async function mirrorEdition(
    tx: Tx,
    bookId: string,
    sentCover: string | null | undefined,
) {
    const edition = await editionSnapshot(tx, bookId);
    return { ...edition, cover_url: edition.cover_url ?? sentCover ?? null };
}

// The book as its catalogue edition describes it, and the edition's work
// (null outside the catalogue), read once for the review and default edition.
export async function withCatalogueBook<T extends Book>(
    tx: Tx,
    book: T,
): Promise<{ book: T; workId: string | null }> {
    if (!book.book_id) return { book, workId: null };
    const edition = await mirrorEdition(tx, book.book_id, book.cover_url);
    return {
        book: {
            ...book,
            book_title: edition.title,
            book_author: edition.author,
            cover_url: edition.cover_url,
        },
        workId: edition.work_id,
    };
}

async function withCatalogueSuggestion(
    tx: Tx,
    suggestion: Suggestion,
): Promise<Suggestion> {
    if (!suggestion.suggested_book_id) return suggestion;
    const edition = await mirrorEdition(
        tx,
        suggestion.suggested_book_id,
        suggestion.suggested_cover_url,
    );
    return {
        ...suggestion,
        suggested_book_title: edition.title,
        suggested_book_author: edition.author,
        suggested_cover_url: edition.cover_url,
    };
}

const NO_SUGGESTION = {
    suggested_book_id: null,
    suggested_book_title: null,
    suggested_book_author: null,
    suggested_cover_url: null,
};

// The caller's grid, still open, and the theme of one of its positions.
// The theme comes from the template or a swap card, never from the client:
// it decides which category badges a book counts towards.
export async function openPosition(
    tx: Tx,
    userId: string,
    bingoId: string,
    position: number,
) {
    const bingo = await tx.userBingo.findFirst({
        where: { id: bingoId, user_id: userId },
        select: {
            id: true,
            grid_size: true,
            template_id: true,
            extended_until: true,
            template: { select: { valid_until: true } },
            theme_swaps: { where: { position }, select: { theme_id: true } },
        },
    });
    if (!bingo) throw new HttpError(404, "Not found");
    if (isExpired(bingo)) throw new HttpError(409, "Grid expired");

    const templateCell =
        position < bingo.grid_size
            ? await tx.bingoTemplateCell.findUnique({
                  where: {
                      template_id_position: {
                          template_id: bingo.template_id,
                          position,
                      },
                  },
                  select: { theme_id: true },
              })
            : null;
    if (!templateCell) throw new HttpError(404, "Not found");

    const existing = await tx.userBingoCell.findUnique({
        where: { user_bingo_id_position: { user_bingo_id: bingoId, position } },
        select: { id: true, completed: true },
    });
    if (existing?.completed) throw new HttpError(409, "Cell already completed");

    return {
        themeId: bingo.theme_swaps[0]?.theme_id ?? templateCell.theme_id,
        existingId: existing?.id,
    };
}

const NO_BOOK = {
    book_id: null,
    book_title: null,
    book_author: null,
    book_rating: null,
    book_note: null,
    cover_url: null,
    read_at: null,
    started_at: null,
};

// Completes an empty cell of an open grid, with a book or with a joker
// (completion_source is only ever set here, never by the client).
// Ideas pinned to the cell as a suggestion are used up.
export async function completeCell(
    tx: Tx,
    userId: string,
    bingoId: string,
    position: number,
    content: Book | "joker",
) {
    const { themeId, existingId } = await openPosition(
        tx,
        userId,
        bingoId,
        position,
    );
    const catalogued =
        content === "joker" ? null : await withCatalogueBook(tx, content);
    const workId = catalogued?.workId ?? null;
    const book =
        catalogued &&
        (await withWorkReview(tx, userId, workId, catalogued.book));
    const data = {
        ...(book
            ? { started_at: null, ...book, completion_source: null }
            : { ...NO_BOOK, completion_source: "joker" }),
        ...NO_SUGGESTION,
        completed: true,
    };

    const cell = existingId
        ? await tx.userBingoCell.update({
              where: { id: existingId },
              data,
              select: OWN_CELL_SELECT,
          })
        : await tx.userBingoCell.create({
              data: {
                  ...data,
                  user_bingo_id: bingoId,
                  position,
                  theme_id: themeId,
              },
              select: OWN_CELL_SELECT,
          });
    await tx.userBook.deleteMany({
        where: { user_id: userId, linked_cell_id: cell.id },
    });
    await shareWorkReview(tx, userId, workId, cell);
    await refreshDefaultBook(tx, workId);
    return cell;
}

// Edits the book already logged on a completed cell (note, rating, title…).
// Its grid, theme and completion stay as they are.
export async function editBook(
    db: Db,
    userId: string,
    cellId: string,
    book: Book,
) {
    return db.$transaction(async (tx) => {
        const cell = await tx.userBingoCell.findFirst({
            where: { id: cellId, user_bingo: { user_id: userId } },
            select: { completed: true, book_title: true },
        });
        if (!cell) throw new HttpError(404, "Not found");
        if (!cell.completed || !cell.book_title) {
            throw new HttpError(409, "No book to edit");
        }
        const { book: data, workId } = await withCatalogueBook(tx, book);
        const updated = await tx.userBingoCell.update({
            where: { id: cellId },
            data,
            select: OWN_CELL_SELECT,
        });
        await shareWorkReview(tx, userId, workId, updated);
        await refreshDefaultBook(tx, workId);
        return updated;
    });
}

export function logBook(
    db: Db,
    userId: string,
    bingoId: string,
    position: number,
    book: Book,
) {
    return db.$transaction((tx) =>
        completeCell(tx, userId, bingoId, position, book),
    );
}

// Pins a reading idea on an empty cell, without completing it.
export async function writeSuggestion(
    tx: Tx,
    userId: string,
    bingoId: string,
    position: number,
    content: Suggestion,
) {
    const { themeId, existingId } = await openPosition(
        tx,
        userId,
        bingoId,
        position,
    );
    const suggestion = await withCatalogueSuggestion(tx, content);
    return existingId
        ? tx.userBingoCell.update({
              where: { id: existingId },
              data: { ...NO_SUGGESTION, ...suggestion },
              select: OWN_CELL_SELECT,
          })
        : tx.userBingoCell.create({
              data: {
                  ...suggestion,
                  user_bingo_id: bingoId,
                  position,
                  theme_id: themeId,
              },
              select: OWN_CELL_SELECT,
          });
}

// The book fields of a cell or library row; callers set book_title, known non-null there.
export const bookOf = (cell: Omit<Book, "book_title">) => ({
    book_id: cell.book_id,
    book_author: cell.book_author,
    book_rating: cell.book_rating,
    book_note: cell.book_note,
    cover_url: cell.cover_url,
    read_at: cell.read_at,
    started_at: cell.started_at,
});

// Copies the books of the matching cells to the library, as read books not yet placed,
// before those cells go away. Jokers carry no book and are lost.
export async function returnBooksToLibrary(
    tx: Tx,
    userId: string,
    cells: Prisma.UserBingoCellWhereInput,
) {
    const withBooks = await tx.userBingoCell.findMany({
        where: { ...cells, completed: true, book_title: { not: null } },
    });
    return tx.userBook.createManyAndReturn({
        data: withBooks.map((cell) => ({
            ...bookOf(cell),
            book_title: cell.book_title!,
            user_id: userId,
            status: "read" as const,
        })),
    });
}

// Unchecks a cell. Its book goes back to the library (returned, for the app's cache).
export function clearCell(
    db: Db,
    userId: string,
    bingoId: string,
    position: number,
) {
    return db.$transaction(async (tx) => {
        const cell = await tx.userBingoCell.findFirst({
            where: {
                user_bingo_id: bingoId,
                position,
                user_bingo: { user_id: userId },
            },
            select: { id: true },
        });
        if (!cell) throw new HttpError(404, "Not found");

        const [userBook] = await returnBooksToLibrary(tx, userId, {
            id: cell.id,
        });
        await tx.userBingoCell.delete({ where: { id: cell.id } });
        return { user_book: userBook ?? null };
    });
}

// Moves a logged book to another open cell, in any of the caller's grids.
// Jokers move through the card route (its audit trail follows the cell).
export function moveBook(
    db: Db,
    userId: string,
    cellId: string,
    target: { bingoId: string; position: number },
) {
    return db.$transaction(async (tx) => {
        const source = await tx.userBingoCell.findFirst({
            where: { id: cellId, user_bingo: { user_id: userId } },
        });
        if (!source) throw new HttpError(404, "Not found");
        if (source.completion_source === "joker") {
            throw new HttpError(409, "Jokers move with the joker card");
        }
        if (!source.completed || !source.book_title)
            throw new HttpError(409, "No book to move");

        await tx.userBingoCell.delete({ where: { id: source.id } });
        return completeCell(tx, userId, target.bingoId, target.position, {
            ...bookOf(source),
            book_title: source.book_title,
        });
    });
}

// Unpins a reading idea from a cell (the idea itself stays in the library).
export async function removeSuggestion(
    tx: Tx,
    userId: string,
    cellId: string,
): Promise<void> {
    const cell = await tx.userBingoCell.findFirst({
        where: { id: cellId, user_bingo: { user_id: userId } },
        select: { completed: true },
    });
    if (!cell) throw new HttpError(404, "Not found");
    // A suggestion-only row has nothing else to keep.
    if (cell.completed) {
        await tx.userBingoCell.update({
            where: { id: cellId },
            data: NO_SUGGESTION,
        });
    } else {
        await tx.userBingoCell.delete({ where: { id: cellId } });
    }
}

export async function clearSuggestion(
    db: Db,
    userId: string,
    cellId: string,
): Promise<void> {
    await db.$transaction((tx) => removeSuggestion(tx, userId, cellId));
}
