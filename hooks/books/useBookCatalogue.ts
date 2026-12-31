import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../../lib/api";
import { CATALOGUE_BOOK_QUERY_KEY } from "../../query/keys";
import {
    invalidateWorkReadings,
    patchWorkRating,
} from "../../query/workReadings";
import type {
    BookPage,
    CatalogueBookIds,
    CatalogueEntry,
    CatalogueImportRef,
    ThemeBook,
} from "../../types";

export const MIN_BOOK_QUERY_LENGTH = 3;
// The API caches searches for an hour on the CDN: no need to refetch sooner.
const SEARCH_STALE_MS = 1000 * 60 * 60;
const THEME_BOOKS_STALE_MS = 1000 * 60 * 10;

export function useBookSearch(typed: string) {
    // "Hiver  Cosy" and "hiver cosy" share one CDN entry (and one source call).
    const query = typed.toLowerCase().replace(/\s+/g, " ").trim();
    return useQuery({
        queryKey: ["catalogue", "search", query],
        queryFn: () =>
            api<CatalogueEntry[]>(
                "GET",
                `/catalogue/search?q=${encodeURIComponent(query)}`,
            ),
        enabled: query.length >= MIN_BOOK_QUERY_LENGTH,
        staleTime: SEARCH_STALE_MS,
    });
}

/** The exact edition behind a scanned ISBN; null when no source knows it. */
export function useBookByIsbn(isbn: string) {
    return useQuery({
        queryKey: ["catalogue", "isbn", isbn],
        queryFn: async () => {
            try {
                return await api<CatalogueEntry>(
                    "GET",
                    `/catalogue/isbn/${encodeURIComponent(isbn)}`,
                );
            } catch (error) {
                // 400: not a valid ISBN (e.g. a non-book EAN-13), 404: unknown.
                if (
                    error instanceof ApiError &&
                    (error.status === 400 || error.status === 404)
                ) {
                    return null;
                }
                throw error;
            }
        },
        enabled: isbn.length > 0,
        staleTime: SEARCH_STALE_MS,
    });
}

/** Adds a source hit to the catalogue; returns the ids to send as book_id. */
export function useImportBook() {
    return useMutation({
        mutationFn: (ref: CatalogueImportRef) =>
            api<CatalogueBookIds>("POST", "/catalogue/import", ref),
    });
}

/** What other readers read for a theme, most read first, then their ideas. */
export function useThemeBooks(themeId: string) {
    return useQuery({
        queryKey: ["catalogue", "theme", themeId],
        queryFn: () =>
            api<ThemeBook[]>("GET", `/catalogue/themes/${themeId}/books`),
        staleTime: THEME_BOOKS_STALE_MS,
    });
}

export function useBookPage(bookId: string) {
    return useQuery({
        queryKey: [...CATALOGUE_BOOK_QUERY_KEY, bookId],
        queryFn: () => api<BookPage>("GET", `/catalogue/books/${bookId}`),
        enabled: bookId.length > 0,
        // Readings are edited from other screens: refetch on every visit.
        staleTime: 0,
    });
}

/** Moves all the caller's readings of the work to this edition (book id). */
export function useSetMyEdition() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (bookId: string) =>
            api<void>("PUT", `/catalogue/books/${bookId}/mine`),
        onSuccess: () => invalidateWorkReadings(queryClient, { shared: true }),
    });
}

/** Rates the work from its page: the rating goes on all my readings of it. */
export function useRateWork() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ bookId, rating }: { bookId: string; rating: number }) =>
            api<{ book_rating: number }>(
                "PUT",
                `/catalogue/books/${bookId}/my-rating`,
                { book_rating: rating },
            ),
        onSuccess: (_, { bookId, rating }) => {
            const page = queryClient.getQueryData<BookPage>([
                ...CATALOGUE_BOOK_QUERY_KEY,
                bookId,
            ]);
            if (page) patchWorkRating(queryClient, page, rating);
            else invalidateWorkReadings(queryClient, { shared: true });
        },
    });
}
