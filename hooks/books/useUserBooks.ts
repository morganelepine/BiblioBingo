import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { UserBook, UserBookStatus } from "../../types";

export const USER_BOOKS_QUERY_KEY = ["user_books"] as const;

const USER_BOOKS_FIELDS =
    "id, status, book_title, book_author, book_rating, cover_url, read_at, linked_cell_id, created_at";
// book_note is a private field, included only for the current user's own books.
const USER_BOOKS_SELECT = `${USER_BOOKS_FIELDS}, book_note`;

export function useUserBooksQuery() {
    return useQuery({
        queryKey: USER_BOOKS_QUERY_KEY,
        queryFn: async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return [];

            const { data, error } = await supabase
                .from("user_books")
                .select(USER_BOOKS_SELECT)
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) throw error;

            return data as UserBook[];
        },
    });
}

export function useFriendUserBooksQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["user_books", "friend", friendId],
        enabled: !!friendId,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("user_books")
                .select(USER_BOOKS_FIELDS)
                .eq("user_id", friendId as string)
                .order("created_at", { ascending: false });

            if (error) throw error;

            return data as UserBook[];
        },
    });
}

type AddUserBookInput = {
    status: UserBookStatus;
    book_title: string;
    book_author?: string;
    cover_url?: string;
    book_rating?: number;
    book_note?: string;
    read_at?: string;
};

export function useAddUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: AddUserBookInput) => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            const { data, error } = await supabase
                .from("user_books")
                .insert({ ...input, user_id: user.id })
                .select(USER_BOOKS_SELECT)
                .single();

            if (error) throw error;

            return data as UserBook;
        },
        onSuccess: (data) => {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) => [data, ...(current ?? [])],
            );
        },
    });
}

type UpdateUserBookInput = {
    id: string;
    book_title: string;
    book_author?: string | null;
    cover_url?: string | null;
    book_rating?: number | null;
    book_note?: string | null;
    read_at?: string | null;
};

export function useUpdateUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, ...payload }: UpdateUserBookInput) => {
            const { data, error } = await supabase
                .from("user_books")
                .update(payload)
                .eq("id", id)
                .select(USER_BOOKS_SELECT)
                .single();

            if (error) throw error;

            return data as UserBook;
        },
        onSuccess: (data) => {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) =>
                    current?.map((book) => (book.id === data.id ? data : book)),
            );
        },
    });
}

/** Pins an idea to the cell it was just suggested onto, without deleting it
 * It stays visible as "pending" until that cell is actually completed
 * (see useUpdateCell, which deletes it at that point). */
export function useLinkUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            id,
            linked_cell_id,
        }: {
            id: string;
            linked_cell_id: string;
        }) => {
            const { data, error } = await supabase
                .from("user_books")
                .update({ linked_cell_id })
                .eq("id", id)
                .select(USER_BOOKS_SELECT)
                .single();

            if (error) throw error;

            return data as UserBook;
        },
        onSuccess: (data) => {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) =>
                    current?.map((book) => (book.id === data.id ? data : book)),
            );
        },
    });
}

export function useDeleteUserBook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            id,
            status,
            linked_cell_id,
        }: {
            id: string;
            status: UserBookStatus;
            linked_cell_id?: string;
        }) => {
            const clearedCellId =
                status === "idea" && linked_cell_id ? linked_cell_id : null;

            if (clearedCellId) {
                const { error: cellError } = await supabase
                    .from("user_bingo_cells")
                    .delete()
                    .eq("id", clearedCellId);

                if (cellError) throw cellError;
            }

            const { error } = await supabase
                .from("user_books")
                .delete()
                .eq("id", id);

            if (error) throw error;

            return { clearedCellId };
        },
        onSuccess: ({ clearedCellId }, { id }) => {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) => current?.filter((book) => book.id !== id),
            );

            if (clearedCellId) {
                queryClient.invalidateQueries({ queryKey: ["bingos"] });
            }
        },
    });
}
