import type { Db } from "../db/prisma.js";
import type { Prisma, UserBookStatus } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";
import {
    type Book,
    bookOf,
    removeSuggestion,
    completeCell,
    withCatalogueBook,
    writeSuggestion,
} from "./cells.js";
import { refreshDefaultBook } from "./bookCatalogue.js";
import { DAY_MS } from "../lib/day.js";
import { logPages } from "./readingStreak.js";
import { shareWorkReview, withWorkReview, workIdOf } from "./workReview.js";

type Viewer = "owner" | "friend";

// Books logged on the user's grids, newest read first, shaped as the library
// lists them. Friends never get book_note (private).
export async function listGridBooks(db: Db, userId: string, viewer: Viewer) {
    const cells = await db.userBingoCell.findMany({
        where: {
            completed: true,
            book_title: { not: null },
            user_bingo: { user_id: userId },
        },
        orderBy: { read_at: "desc" },
        select: {
            id: true,
            user_bingo_id: true,
            book_id: true,
            book_title: true,
            book_author: true,
            book_rating: true,
            book_note: viewer === "owner",
            cover_url: true,
            read_at: true,
            // The edition's length and its work, for the stats.
            book: { select: { page_count: true, work_id: true } },
            user_bingo: { select: { title: true } },
            theme: { select: { label: true, category: true } },
        },
    });
    return cells.map(({ id, user_bingo, theme, ...book }) => ({
        ...book,
        user_bingo_cell_id: id,
        user_bingo_title: user_bingo.title,
        theme_label: theme.label,
        theme_category: theme.category,
    }));
}

const userBookSelect = (viewer: Viewer) =>
    ({
        id: true,
        status: true,
        book_id: true,
        book_title: true,
        book_author: true,
        book_rating: true,
        book_note: viewer === "owner",
        cover_url: true,
        read_at: true,
        current_page: true,
        page_total: true,
        started_at: true,
        // The edition's length, offered when the reader has no total yet;
        // its work, so the stats count a book once.
        book: { select: { page_count: true, work_id: true } },
        linked_cell_id: true,
        created_at: true,
    }) satisfies Prisma.UserBookSelect;

const OWN_USER_BOOK_SELECT = userBookSelect("owner");

// Read books not yet placed, reading ideas and the book in progress, newest first.
export function listUserBooks(db: Db, userId: string, viewer: Viewer) {
    return db.userBook.findMany({
        where: { user_id: userId },
        orderBy: { created_at: "desc" },
        select: userBookSelect(viewer),
    });
}

// The database CHECK, as a 400: only a read book has a rating or read date.
function assertConsistent(status: UserBookStatus, book: Partial<Book>): void {
    if (
        status !== "read" &&
        (book.book_rating != null || book.read_at != null)
    ) {
        throw new HttpError(400, "Only a read book has a rating or read date");
    }
}

// One book in progress at a time: starting another sends the previous one
// back to the ideas.
async function setAsideCurrentReading(
    tx: Prisma.TransactionClient,
    userId: string,
) {
    await tx.userBook.updateMany({
        where: { user_id: userId, status: "reading" },
        data: { status: "idea" },
    });
}

export function addUserBook(
    db: Db,
    userId: string,
    status: UserBookStatus,
    book: Book,
) {
    assertConsistent(status, book);
    return db.$transaction(async (tx) => {
        const { book: withBook, workId } = await withCatalogueBook(tx, book);
        const data =
            status === "read"
                ? await withWorkReview(tx, userId, workId, withBook)
                : withBook;
        const started = status === "reading" ? { started_at: new Date() } : {};
        if (status === "reading") await setAsideCurrentReading(tx, userId);
        const created = await tx.userBook.create({
            data: { ...data, ...started, status, user_id: userId },
            select: OWN_USER_BOOK_SELECT,
        });
        if (status === "read") {
            await shareWorkReview(tx, userId, workId, created);
        }
        await refreshDefaultBook(tx, workId);
        return created;
    });
}

async function ownUserBook(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
) {
    const userBook = await tx.userBook.findFirst({
        where: { id, user_id: userId },
    });
    if (!userBook) throw new HttpError(404, "Not found");
    return userBook;
}

// Edits the book itself; its status and cell link change only through apply.
export function updateUserBook(db: Db, userId: string, id: string, book: Book) {
    return db.$transaction(async (tx) => {
        const { status } = await ownUserBook(tx, userId, id);
        assertConsistent(status, book);
        const { book: data, workId } = await withCatalogueBook(tx, book);
        const updated = await tx.userBook.update({
            where: { id },
            data,
            select: OWN_USER_BOOK_SELECT,
        });
        if (status === "read") {
            await shareWorkReview(tx, userId, workId, updated);
        }
        await refreshDefaultBook(tx, workId);
        return updated;
    });
}

async function ownUserBookIn(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
    status: UserBookStatus,
) {
    const userBook = await ownUserBook(tx, userId, id);
    if (userBook.status !== status) {
        throw new HttpError(409, `Not a ${status} book`);
    }
    return userBook;
}

// An idea becomes the book in progress; it stays suggested on its cell.
// A book set aside then resumed keeps its first start date.
export function startUserBook(db: Db, userId: string, id: string) {
    return db.$transaction(async (tx) => {
        const idea = await ownUserBookIn(tx, userId, id, "idea");
        await setAsideCurrentReading(tx, userId);
        return tx.userBook.update({
            where: { id },
            data: {
                status: "reading",
                started_at: idea.started_at ?? new Date(),
            },
            select: OWN_USER_BOOK_SELECT,
        });
    });
}

// The book in progress goes back to the ideas.
export function setAsideUserBook(db: Db, userId: string, id: string) {
    return db.$transaction(async (tx) => {
        await ownUserBookIn(tx, userId, id, "reading");
        return tx.userBook.update({
            where: { id },
            data: { status: "idea" },
            select: OWN_USER_BOOK_SELECT,
        });
    });
}

export type Review = Pick<Book, "book_rating" | "book_note"> & {
    read_at: Date;
};

// The book in progress is read: it joins the library's read books, with the
// rating and note shared by the caller's other readings of the work.
// Finished `today`, the pages from the last one noted to the end are logged.
export function finishUserBook(
    db: Db,
    userId: string,
    id: string,
    { today, ...review }: Review & { today?: Date },
) {
    return db.$transaction(async (tx) => {
        const userBook = await ownUserBookIn(tx, userId, id, "reading");
        if (today) {
            const total =
                userBook.page_total ??
                (await editionPageCount(tx, userBook.book_id));
            await logPages(
                tx,
                userId,
                today,
                total == null ? 0 : pagesRead(userBook, total, today),
                { book_title: userBook.book_title, cover_url: userBook.cover_url },
            );
        }
        const workId = userBook.book_id
            ? await workIdOf(tx, userBook.book_id)
            : null;
        const data = await withWorkReview(tx, userId, workId, review);
        const finished = await tx.userBook.update({
            where: { id },
            data: { ...data, status: "read", current_page: null },
            select: OWN_USER_BOOK_SELECT,
        });
        await shareWorkReview(tx, userId, workId, finished);
        await refreshDefaultBook(tx, workId);
        return finished;
    });
}

export type Progress = {
    /** The reader's local day comes with the page: it logs the pages read. */
    page?: { current_page: number; page_total?: number | null; today: Date };
    started_at?: Date;
    /** A timed reading ending on this page. */
    session?: {
        started_at: Date;
        ended_at: Date;
        duration_seconds: number;
        start_page: number;
    };
};

// Pages read since the last note. The first note of a book started days ago
// only sets where the reader is: those pages weren't all read today.
function pagesRead(
    userBook: { current_page: number | null; started_at: Date | null },
    currentPage: number,
    today: Date,
) {
    const previous = userBook.current_page;
    if (previous === null) {
        const recent =
            !userBook.started_at ||
            userBook.started_at.getTime() >= today.getTime() - DAY_MS;
        return recent ? currentPage : 0;
    }
    return Math.max(0, currentPage - previous);
}

// The page reached in the book in progress, and when it was started.
// Without a total of its own, the page count is the edition's, when the catalogue knows it.
export function setReadingProgress(
    db: Db,
    userId: string,
    id: string,
    { page, started_at, session }: Progress,
) {
    return db.$transaction(async (tx) => {
        const userBook = await ownUserBookIn(tx, userId, id, "reading");
        const pages: Prisma.UserBookUpdateInput = {};
        if (page) {
            const { current_page, today } = page;
            const total =
                page.page_total ??
                userBook.page_total ??
                (await editionPageCount(tx, userBook.book_id));
            if (total != null && current_page > total) {
                throw new HttpError(400, "current_page is past page_total");
            }
            Object.assign(pages, { current_page, page_total: total });
            await logPages(
                tx,
                userId,
                today,
                pagesRead(userBook, current_page, today),
                {
                    book_title: userBook.book_title,
                    cover_url: userBook.cover_url,
                },
            );
            if (session) {
                const { start_page, ...times } = session;
                await tx.readingSession.create({
                    data: {
                        ...times,
                        user_id: userId,
                        book_id: userBook.book_id,
                        book_title: userBook.book_title,
                        pages: current_page - start_page,
                    },
                });
            }
        }
        return tx.userBook.update({
            where: { id },
            data: { ...pages, started_at },
            select: OWN_USER_BOOK_SELECT,
        });
    });
}

async function editionPageCount(
    tx: Prisma.TransactionClient,
    bookId: string | null,
) {
    if (!bookId) return null;
    const book = await tx.book.findUnique({
        where: { id: bookId },
        select: { page_count: true },
    });
    return book?.page_count ?? null;
}

// Deleting an idea or the book in progress also unpins it from the cell it
// was suggested on.
export function deleteUserBook(db: Db, userId: string, id: string) {
    return db.$transaction(async (tx) => {
        const userBook = await ownUserBook(tx, userId, id);
        const clearedCellId =
            userBook.status !== "read" ? userBook.linked_cell_id : null;
        if (clearedCellId) await removeSuggestion(tx, userId, clearedCellId);
        await tx.userBook.delete({ where: { id } });
        return { cleared_cell_id: clearedCellId };
    });
}

// Puts a library book on a cell, in one go:
// - a read book completes the cell and leaves the library;
// - an idea is suggested on the cell (and unpinned from its previous one),
//   staying in the library until that cell is completed.
export function applyUserBook(
    db: Db,
    userId: string,
    id: string,
    target: { bingoId: string; position: number },
) {
    return db.$transaction(async (tx) => {
        const userBook = await ownUserBook(tx, userId, id);

        if (userBook.status === "read") {
            await tx.userBook.delete({ where: { id } });
            const cell = await completeCell(
                tx,
                userId,
                target.bingoId,
                target.position,
                {
                    ...bookOf(userBook),
                    book_title: userBook.book_title,
                },
            );
            return { cell, user_book: null };
        }

        const cell = await writeSuggestion(
            tx,
            userId,
            target.bingoId,
            target.position,
            {
                suggested_book_id: userBook.book_id,
                suggested_book_title: userBook.book_title,
                suggested_book_author: userBook.book_author,
                suggested_cover_url: userBook.cover_url,
            },
        );
        const previousCellId = userBook.linked_cell_id;
        if (previousCellId && previousCellId !== cell.id) {
            await removeSuggestion(tx, userId, previousCellId);
        }
        const linked = await tx.userBook.update({
            where: { id },
            data: { linked_cell_id: cell.id },
            select: OWN_USER_BOOK_SELECT,
        });
        return { cell, user_book: linked };
    });
}
