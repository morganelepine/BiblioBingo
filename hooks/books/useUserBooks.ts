import {
    type QueryClient,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { api } from "../../lib/api";
import { UserBook, UserBookStatus } from "../../types";
import { useAuth } from "../useAuth";
import { BOOKS_QUERY_KEY } from "./useBooks";

export const USER_BOOKS_QUERY_KEY = ["user_books"] as const;

/** Library books not on a grid: read ones still to place ("Lus") and ideas. */
export function useUserBooksQuery() {
    const { user } = useAuth();
    return useQuery({
        queryKey: USER_BOOKS_QUERY_KEY,
        enabled: !!user,
        queryFn: () => api<UserBook[]>("GET", "/user-books"),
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

// The API copies a read book's rating and note onto my other readings of the
// work: grids and logged books may have changed too.
function invalidateWorkReadings(queryClient: QueryClient, userBook: UserBook) {
    void queryClient.invalidateQueries({ queryKey: ["catalogue", "book"] });
    if (userBook.book_id && userBook.status === "read") {
        void queryClient.invalidateQueries({ queryKey: ["bingos"] });
        void queryClient.invalidateQueries({ queryKey: BOOKS_QUERY_KEY });
    }
}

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
            invalidateWorkReadings(queryClient, data);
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
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) =>
                    current?.map((book) => (book.id === data.id ? data : book)),
            );
            invalidateWorkReadings(queryClient, data);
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
            if (cleared_cell_id) {
                void queryClient.invalidateQueries({ queryKey: ["bingos"] });
            }
        },
    });
}
