import {
    type QueryClient,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { api } from "../../lib/api";
import { UserBook, UserBookStatus } from "../../types";
import { useAuth } from "../useAuth";
import { BINGO_QUERY_KEY, USER_BOOKS_QUERY_KEY } from "../../query/keys";
import { invalidateWorkReadings } from "../../query/workReadings";

export { USER_BOOKS_QUERY_KEY };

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
