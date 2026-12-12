import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";

type Tx = Prisma.TransactionClient;

type Review = {
    book_rating?: Prisma.Decimal | number | null;
    book_note?: string | null;
};

// One rating and one private note per person and work: every reading of the
// work (cells, read library books) carries the same pair, kept in sync here.
// Ideas are left out: they can't be rated.
export function readingsOf(userId: string, workId: string) {
    const ofWork = { book: { work_id: workId } };
    return {
        cells: { ...ofWork, completed: true, user_bingo: { user_id: userId } },
        userBooks: { ...ofWork, user_id: userId, status: "read" as const },
    };
}

export async function workIdOf(tx: Tx, bookId: string) {
    const book = await tx.book.findUnique({
        where: { id: bookId },
        select: { work_id: true },
    });
    return book?.work_id ?? null;
}

// The pair a new reading of the work starts with, when it brings none.
export async function withWorkReview<T extends Review>(
    tx: Tx,
    userId: string,
    workId: string | null,
    reading: T,
): Promise<T> {
    if (!workId) return reading;
    if (reading.book_rating != null && reading.book_note != null) return reading;
    const where = readingsOf(userId, workId);
    const select = { book_rating: true, book_note: true, updated_at: true };
    const [cell, userBook] = await Promise.all([
        tx.userBingoCell.findFirst({ where: where.cells, orderBy: { updated_at: "desc" }, select }),
        tx.userBook.findFirst({ where: where.userBooks, orderBy: { updated_at: "desc" }, select }),
    ]);
    const latest = [cell, userBook]
        .filter((row) => row !== null)
        .sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime())[0];
    return {
        ...reading,
        book_rating: reading.book_rating ?? latest?.book_rating ?? null,
        book_note: reading.book_note ?? latest?.book_note ?? null,
    };
}

// Copies a reading's pair onto the caller's other readings of the same work.
// Only the rows that differ are written: the saved reading and the readings
// already in sync keep their updated_at.
export async function shareWorkReview(
    tx: Tx,
    userId: string,
    workId: string | null,
    review: Review,
): Promise<void> {
    if (!workId) return;
    const where = readingsOf(userId, workId);
    const data = {
        book_rating: review.book_rating ?? null,
        book_note: review.book_note ?? null,
    };
    // IS DISTINCT FROM, spelled out: `book_rating <> 4` skips the null ones.
    const rating = data.book_rating;
    const note = data.book_note;
    const outOfSync = {
        OR: [
            ...(rating === null
                ? [{ book_rating: { not: null } }]
                : [{ book_rating: null }, { book_rating: { not: rating } }]),
            ...(note === null
                ? [{ book_note: { not: null } }]
                : [{ book_note: null }, { book_note: { not: note } }]),
        ],
    };
    await tx.userBingoCell.updateMany({
        where: { ...where.cells, ...outOfSync },
        data,
    });
    await tx.userBook.updateMany({
        where: { ...where.userBooks, ...outOfSync },
        data,
    });
}

// Rates the work from its page; 409 when the caller hasn't read it.
export function rateWork(db: Db, userId: string, bookId: string, rating: number) {
    return db.$transaction(async (tx) => {
        const workId = await workIdOf(tx, bookId);
        if (!workId) throw new HttpError(404, "Not found");
        const where = readingsOf(userId, workId);
        const data = { book_rating: rating };
        const cells = await tx.userBingoCell.updateMany({ where: where.cells, data });
        const userBooks = await tx.userBook.updateMany({ where: where.userBooks, data });
        if (cells.count + userBooks.count === 0) {
            throw new HttpError(409, "Book not read");
        }
        return { book_rating: rating };
    });
}
