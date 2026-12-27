import {
    type QueryClient,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { api } from "../../lib/api";
import { ReadingSessionInput, UserBook, UserBookStatus } from "../../types";
import { useAuth } from "../useAuth";
import {
    BINGO_QUERY_KEY,
    READING_MONTH_QUERY_KEY,
    READING_SESSION_STATS_QUERY_KEY,
    READING_STREAK_QUERY_KEY,
    USER_BOOKS_QUERY_KEY,
} from "../../query/keys";
import { getLocalMonth, getLocalToday } from "../../lib/date";
import { PERSISTED_QUERY } from "../../query/persistence";
import { invalidateWorkReadings } from "../../query/workReadings";

export { USER_BOOKS_QUERY_KEY };

/** Library books not on a grid: read ones still to place ("Lus") and ideas. */
function useUserBooksOptions() {
    const { user } = useAuth();
    return {
        ...PERSISTED_QUERY,
        queryKey: USER_BOOKS_QUERY_KEY,
        enabled: !!user,
        queryFn: () => api<UserBook[]>("GET", "/user-books"),
    };
}

export function useUserBooksQuery() {
    return useQuery(useUserBooksOptions());
}

/** The book in progress, from the library already cached; null when none. */
export function useCurrentReading() {
    return useQuery({
        ...useUserBooksOptions(),
        select: (books: UserBook[]) =>
            books.find((book) => book.status === "reading") ?? null,
    });
}

/** Without book_note: private to its owner. */
export function useFriendUserBooksQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["user_books", "friend", friendId],
        enabled: !!friendId,
        queryFn: () =>
            api<UserBook[]>("GET", `/friends/${friendId}/user-books`),
    });
}

type AddUserBookInput = {
    status: UserBookStatus;
    book_id?: string | null;
    book_title: string;
    book_author?: string;
    cover_url?: string;
    book_rating?: number;
    book_note?: string;
    read_at?: string;
};

// Only a read catalogue book shares its rating and note with the work.
const invalidateAfter = (queryClient: QueryClient, userBook: UserBook) =>
    invalidateWorkReadings(queryClient, {
        shared: !!userBook.book_id && userBook.status === "read",
        patched: USER_BOOKS_QUERY_KEY,
    });

export function useAddUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: AddUserBookInput) =>
            api<UserBook>("POST", "/user-books", input),
        onSuccess: (data) => {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) => [data, ...(current ?? [])],
            );
            invalidateAfter(queryClient, data);
            if (data.status === "reading") refetchDemoted(queryClient);
        },
    });
}

type UpdateUserBookInput = {
    id: string;
    book_id?: string | null;
    book_title: string;
    book_author?: string | null;
    cover_url?: string | null;
    book_rating?: number | null;
    book_note?: string | null;
    read_at?: string | null;
};

/** Edits the book only: its status and pinned cell stay as they are. */
export function useUpdateUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, ...book }: UpdateUserBookInput) =>
            api<UserBook>("PATCH", `/user-books/${id}`, book),
        onSuccess: (data) => {
            replaceUserBook(queryClient, data);
            invalidateAfter(queryClient, data);
        },
    });
}

/** Deleting an idea also unpins it from its cell, in the same request. */
export function useDeleteUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id }: { id: string }) =>
            api<{ cleared_cell_id: string | null }>(
                "DELETE",
                `/user-books/${id}`,
            ),
        onSuccess: ({ cleared_cell_id }, { id }) => {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) => current?.filter((book) => book.id !== id),
            );
            invalidateWorkReadings(queryClient, { shared: false });
            if (cleared_cell_id) {
                void queryClient.invalidateQueries({
                    queryKey: BINGO_QUERY_KEY,
                });
            }
        },
    });
}

/** Moves the book between ideas and in progress. */
export function useSetReadingStatus() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, start }: { id: string; start: boolean }) =>
            api<UserBook>(
                "POST",
                `/user-books/${id}/${start ? "start" : "set-aside"}`,
            ),
        onSuccess: (data, { start }) => {
            replaceUserBook(queryClient, data);
            invalidateWorkReadings(queryClient, { shared: false });
            if (start) refetchDemoted(queryClient);
        },
    });
}

// Starting a book sends the previous one in progress back to the ideas: the
// server owns that rule, so the library is reloaded rather than patched.
function refetchDemoted(queryClient: QueryClient) {
    void queryClient.invalidateQueries({ queryKey: USER_BOOKS_QUERY_KEY });
}

/** Puts the server's copy of a book in the cached library. */
function replaceUserBook(queryClient: QueryClient, changed: UserBook) {
    queryClient.setQueryData<UserBook[]>(USER_BOOKS_QUERY_KEY, (current) =>
        current?.map((book) => (book.id === changed.id ? changed : book)),
    );
}

type ReadingProgressInput = {
    id: string;
    current_page?: number;
    page_total?: number | null;
    started_at?: string;
    /** A timed reading ending on this page. */
    session?: ReadingSessionInput;
};

/** The page reached in the book in progress (and its total, if known),
 * or the day it was started. */
export function useSetReadingProgress() {
    const queryClient = useQueryClient();

    return useMutation({
        // A page noted logs the pages read on the reader's day.
        mutationFn: ({ id, ...progress }: ReadingProgressInput) =>
            api<UserBook>("PUT", `/user-books/${id}/progress`, {
                ...progress,
                ...(progress.current_page !== undefined && {
                    today: getLocalToday(),
                }),
            }),
        onSuccess: (data, { session }) => {
            replaceUserBook(queryClient, data);
            invalidateWorkReadings(queryClient, { shared: false });
            if (session) {
                void queryClient.invalidateQueries({
                    queryKey: READING_SESSION_STATS_QUERY_KEY,
                });
            }
            invalidateTodayLog(queryClient);
        },
    });
}

// Only today's log changed: this month, and the streak.
function invalidateTodayLog(queryClient: QueryClient) {
    for (const queryKey of [
        [...READING_MONTH_QUERY_KEY, getLocalMonth()],
        READING_STREAK_QUERY_KEY,
    ]) {
        void queryClient.invalidateQueries({ queryKey });
    }
}

type FinishUserBookInput = {
    id: string;
    book_rating?: number | null;
    book_note?: string | null;
    read_at: string;
    /** The reader's day, when finished today. */
    today?: string;
};

/** The book in progress is read: it joins the read books still to place. */
export function useFinishUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, ...review }: FinishUserBookInput) =>
            api<UserBook>("POST", `/user-books/${id}/finish`, review),
        onSuccess: (data, { today }) => {
            replaceUserBook(queryClient, data);
            invalidateAfter(queryClient, data);
            if (today) invalidateTodayLog(queryClient);
        },
    });
}
