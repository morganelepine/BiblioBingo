import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { BookEntry } from "../../types";
import { useAuth } from "../useAuth";

export const BOOKS_QUERY_KEY = ["books"] as const;

/** Books logged on the user's grids, most recently read first. */
export function useBooksQuery() {
    const { user } = useAuth();
    return useQuery({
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
