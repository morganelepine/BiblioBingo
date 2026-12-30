import { CategoryBlock } from "../constants/theme";
import { Bingo, BookEntry, ThemeCategory, UserBook } from "../types";
import { isBingoComplete } from "./bingo";
import { getCurrentYear, getDateMonth, getDateYear } from "./date";

/** The year a reading counts in: an undated one counts in the current year. */
const yearOf = (date: string | undefined) =>
    getDateYear(date) ?? getCurrentYear();

/** The years with a finished book, and the current one, oldest first. */
export function statsYears(readBooks: { read_at?: string }[]): number[] {
    const years = new Set(readBooks.map((book) => yearOf(book.read_at)));
    years.add(getCurrentYear());
    return [...years].sort((a, b) => a - b);
}

/** The books finished during `year`. */
export function readInYear<T extends { read_at?: string }>(
    books: T[] | undefined,
    year: number,
): T[] {
    return (books ?? []).filter((book) => yearOf(book.read_at) === year);
}

type ReadBookLike = {
    read_at?: string;
    book_title: string;
    book_rating?: number;
    book_author?: string;
    cover_url?: string;
    /** The reader's own count, set while it was in progress. */
    page_total?: number | null;
    book?: { page_count: number | null; work_id?: string } | null;
};

/** What identifies a book, whichever list it comes from. */
export type BookRef = Pick<
    UserBook,
    "book_id" | "book_title" | "book_author" | "cover_url" | "book"
>;

const textKey = (book: BookRef) =>
    `${book.book_title.trim()}|${(book.book_author ?? "").trim()}`.toLowerCase();

const bookKey = (book: ReadBookLike) => book.book?.work_id ?? textKey(book);

/** Same work, or same title and author when one isn't in the catalogue. */
export function isSameBook(a: BookRef, b: BookRef): boolean {
    const workA = a.book?.work_id;
    const workB = b.book?.work_id;
    return workA && workB ? workA === workB : textKey(a) === textKey(b);
}

/** Each book once, even when on several cells or also in the library: the
 * rated reading wins. Same rule as the genres, counted by work in the API. */
export function uniqueBooks<T extends ReadBookLike>(books: T[]): T[] {
    const byKey = new Map<string, T>();
    for (const book of books) {
        const key = bookKey(book);
        const kept = byKey.get(key);
        if (!kept || (!kept.book_rating && book.book_rating)) {
            byKey.set(key, book);
        }
    }
    return [...byKey.values()];
}

/** Every book the user has actually finished */
export function normalizeReadBooks(
    bookEntries: BookEntry[] | undefined,
    userBooks: UserBook[] | undefined,
): ReadBookLike[] {
    return [
        ...(bookEntries ?? []),
        ...(userBooks ?? []).filter((b) => b.status === "read"),
    ];
}

/** Average length of these books, leaving out those of unknown length. */
export function averageBookPages(
    readBooks: ReadBookLike[],
): number | undefined {
    const lengths = readBooks
        .map((b) => b.page_total ?? b.book?.page_count)
        .filter((pages) => !!pages) as number[];
    if (lengths.length === 0) return undefined;
    const sum = lengths.reduce((acc, pages) => acc + pages, 0);
    return Math.round(sum / lengths.length);
}

/** Books read per calendar month, index 0 = January: one year's books. */
export function countBooksByMonth(readBooks: ReadBookLike[]): number[] {
    const counts = new Array(12).fill(0) as number[];
    for (const book of readBooks) {
        const month = getDateMonth(book.read_at);
        if (month === undefined) continue;
        counts[month] += 1;
    }
    return counts;
}

export function averageBookRating(
    readBooks: ReadBookLike[],
): number | undefined {
    const rated = readBooks.filter((b) => !!b.book_rating);
    if (rated.length === 0) return undefined;
    const sum = rated.reduce((acc, b) => acc + (b.book_rating ?? 0), 0);
    return sum / rated.length;
}

export type RatingCount = { rating: number; count: number };

export function countBooksByRating(readBooks: ReadBookLike[]): RatingCount[] {
    const counts = new Map<number, number>();
    for (const book of readBooks) {
        if (!book.book_rating) continue;
        counts.set(book.book_rating, (counts.get(book.book_rating) ?? 0) + 1);
    }
    return Array.from(counts, ([rating, count]) => ({ rating, count })).sort(
        (a, b) => b.rating - a.rating,
    );
}

export type AuthorCount = { author: string; count: number };

/** Undefined unless some author was read at least twice. */
export function findTopAuthors(readBooks: ReadBookLike[]): AuthorCount[] {
    const counts = new Map<string, number>();
    for (const book of readBooks) {
        if (!book.book_author) continue;
        counts.set(book.book_author, (counts.get(book.book_author) ?? 0) + 1);
    }
    return Array.from(counts, ([author, count]) => ({ author, count }))
        .filter((a) => a.count >= 2)
        .sort((a, b) => b.count - a.count);
}

export type CategoryCount = { category: ThemeCategory; count: number };

export function countBooksByCategory(
    bookEntries: BookEntry[] | undefined,
): CategoryCount[] {
    const counts = new Map<ThemeCategory, number>();
    for (const book of bookEntries ?? []) {
        if (!book.theme_category) continue;
        counts.set(
            book.theme_category,
            (counts.get(book.theme_category) ?? 0) + 1,
        );
    }
    return (Object.keys(CategoryBlock) as ThemeCategory[])
        .map((category) => ({ category, count: counts.get(category) ?? 0 }))
        .filter((c) => c.count > 0);
}

/** Grids completed during `year`: the year of their last completed cell. */
export function countBingosCompletedInYear(
    bingos: Bingo[],
    year: number,
): number {
    return bingos.filter((bingo) => {
        if (!isBingoComplete(bingo)) return false;
        const last = bingo.cells
            .map((cell) => cell.read_at ?? cell.updated_at ?? "")
            .reduce((latest, date) => (date > latest ? date : latest), "");
        return yearOf(last || undefined) === year;
    }).length;
}

/** Badges earned during `year`. */
export function countEarnedInYear(
    badges: { earned_at: string }[] | undefined,
    year: number,
): number {
    return (badges ?? []).filter((b) => getDateYear(b.earned_at) === year)
        .length;
}
