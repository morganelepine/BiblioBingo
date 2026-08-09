import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { FavoriteBook } from "../../types";

export const FAVORITE_BOOKS_QUERY_KEY = ["favorite-books"] as const;

export function useFavoriteBooksQuery() {
    return useQuery({
        queryKey: FAVORITE_BOOKS_QUERY_KEY,
        queryFn: async () => {
            const { data, error } = await supabase.rpc("get_favorite_books");
            if (error) throw error;
            return data as FavoriteBook[];
        },
    });
}
