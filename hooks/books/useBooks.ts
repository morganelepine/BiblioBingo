import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { BookEntry } from "../../types";
import { BOOKS_QUERY_KEY } from "../../query/keys";
import { PERSISTED_QUERY } from "../../query/persistence";
import { useAuth } from "../useAuth";

export { BOOKS_QUERY_KEY };

/** Books logged on the user's grids, most recently read first. */
export function useBooksQuery() {
    const { user } = useAuth();
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: BOOKS_QUERY_KEY,
        enabled: !!user,
        queryFn: () => api<BookEntry[]>("GET", "/books"),
    });
}

/** Without book_note: private to its owner. */
export function useFriendBooksQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["books", "friend", friendId],
        enabled: !!friendId,
        queryFn: () => api<BookEntry[]>("GET", `/friends/${friendId}/books`),
    });
}
