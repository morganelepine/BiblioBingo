import { useQuery } from "@tanstack/react-query";
import { toHttps } from "../../lib/url";
import { reportError } from "../../lib/reportError";

declare const process: { env: Record<string, string | undefined> };

export interface GoogleBook {
    id: string;
    title: string;
    authors: string[];
    thumbnail?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapVolume(item: any): GoogleBook {
    return {
        id: item.id,
        title: item.volumeInfo?.title ?? "",
        authors: item.volumeInfo?.authors ?? [],
        thumbnail: toHttps(
            item.volumeInfo?.imageLinks?.thumbnail ??
                item.volumeInfo?.imageLinks?.smallThumbnail,
        ),
    };
}

class GoogleBooksError extends Error {
    status: number;
    constructor(status: number, body: string) {
        super(`Google Books API error ${status}: ${body}`);
        this.status = status;
    }
}

const REQUEST_TIMEOUT_MS = 4000;

async function fetchWithTimeout(url: string): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
        return await fetch(url, { signal: controller.signal });
    } finally {
        clearTimeout(timeout);
    }
}

async function searchGoogleBooks(query: string): Promise<GoogleBook[]> {
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=8&key=${process.env.EXPO_PUBLIC_GOOGLE_BOOKS_KEY}`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) {
        const body = await res.text().catch(() => "");
        const error = new GoogleBooksError(res.status, body);
        reportError("Google Books API error:", error);
        throw error;
    }
    const data = await res.json();
    return (data.items ?? []).map(mapVolume);
}

async function fetchCoverByTitle(
    book: GoogleBook,
): Promise<string | undefined> {
    if (!book.title) return undefined;
    const query = [book.title, ...book.authors].join(" ");
    try {
        const candidates = await searchGoogleBooks(query);
        return candidates.find((c) => c.thumbnail)?.thumbnail;
    } catch {
        return undefined;
    }
}

async function fetchBookByIsbn(isbn: string): Promise<GoogleBook | null> {
    const books = await searchGoogleBooks(`isbn:${isbn}`);
    const book = books[0] ?? null;
    if (!book || book.thumbnail) return book;

    const cover = await fetchCoverByTitle(book);
    return cover ? { ...book, thumbnail: cover } : book;
}

// 429/403 (quota, restrictions) won't succeed on retry — back off.
// 503 "backendFailed" is a longstanding, well-known Google Books API
// reliability issue: most single requests fail (~75% in testing).
// Concurrent requests tend to fail together (same backend replica), but
// each request's own ~1-1.5s latency already spaces retries out enough to
// reach a healthy replica — no need to add extra artificial delay on top.
function shouldRetry(failureCount: number, error: unknown): boolean {
    const status = error instanceof GoogleBooksError ? error.status : undefined;
    if (status && status < 500) return false;
    return failureCount < 6;
}

export function useGoogleBooksSearch(query: string) {
    return useQuery({
        queryKey: ["google-books", query],
        queryFn: () => searchGoogleBooks(query),
        enabled: query.trim().length >= 2,
        staleTime: 1000 * 60 * 5,
        retry: shouldRetry,
        retryDelay: 0,
    });
}

export function useGoogleBookByIsbn(isbn: string) {
    return useQuery({
        queryKey: ["google-books-isbn", isbn],
        queryFn: () => fetchBookByIsbn(isbn),
        enabled: isbn.trim().length > 0,
        staleTime: 1000 * 60 * 5,
        retry: shouldRetry,
        retryDelay: 0,
    });
}
