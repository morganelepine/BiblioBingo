import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { PERSISTED_QUERY } from "../../query/persistence";
import { FavoriteBook } from "../../types";

export const FAVORITE_BOOKS_QUERY_KEY = ["favorite-books"] as const;

export function useFavoriteBooksQuery() {
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: FAVORITE_BOOKS_QUERY_KEY,
        queryFn: () => api<FavoriteBook[]>("GET", "/favorite-books"),
    });
}
