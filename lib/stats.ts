import { CategoryBlock } from "../constants/theme";
import { BookEntry, ThemeCategory, UserBook } from "../types";
import { getDateMonth, getDateYear } from "./date";

type ReadBookLike = {
    read_at?: string;
    book_rating?: number;
    book_author?: string;
    /** The reader's own count, set while it was in progress. */
    page_total?: number | null;
    book?: { page_count: number | null } | null;
};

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

/** Books read during `year`. */
export function countBooksInYear(
    readBooks: ReadBookLike[],
    year: number,
): number {
    return readBooks.filter((b) => (getDateYear(b.read_at) ?? year) === year)
        .length;
}

/** Pages of the books read during `year`, as far as their length is known. */
export function countPagesInYear(
    readBooks: ReadBookLike[],
    year: number,
): number {
    return readBooks
        .filter((b) => (getDateYear(b.read_at) ?? year) === year)
        .reduce((sum, b) => sum + (b.page_total ?? b.book?.page_count ?? 0), 0);
}

/** Books read per calendar month of `year`, index 0 = January. */
export function countBooksByMonth(
    readBooks: ReadBookLike[],
    year: number,
): number[] {
    const counts = new Array(12).fill(0) as number[];
    for (const book of readBooks) {
        if (getDateYear(book.read_at) !== year) continue;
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
