import { useQuery } from "@tanstack/react-query";
import { pick } from "../../lib/pick";
import { supabase } from "../../lib/supabase";
import { BookEntry, ThemeCategory } from "../../types";

export const BOOKS_QUERY_KEY = ["books"] as const;

type RawTheme =
    | { label: string; category: ThemeCategory }
    | { label: string; category: ThemeCategory }[]
    | null;
type RawBingo = { title: string } | { title: string }[] | null;

type RawBookRow = {
    id: string;
    user_bingo_id: string;
    book_title: string;
    book_author?: string;
    book_rating?: number;
    book_note?: string;
    cover_url?: string;
    read_at?: string;
    user_bingos: RawBingo;
    themes: RawTheme;
};

const USER_BOOK_CELLS_FIELDS =
    "id, user_bingo_id, book_title, book_author, book_rating, cover_url, read_at, user_bingos!inner(title, user_id), themes(label, category)";
// book_note is a private field, included only for the current user's own books.
const USER_BOOK_CELLS_SELECT = `${USER_BOOK_CELLS_FIELDS}, book_note`;

function mapBookRow(row: RawBookRow): BookEntry {
    const bingo = pick(row.user_bingos);
    const theme = pick(row.themes);
    return {
        user_bingo_cell_id: row.id,
        user_bingo_id: row.user_bingo_id,
        user_bingo_title: bingo?.title ?? "",
        book_title: row.book_title,
        book_author: row.book_author,
        book_rating: row.book_rating,
        book_note: row.book_note,
        cover_url: row.cover_url,
        read_at: row.read_at,
        theme_label: theme?.label,
        theme_category: theme?.category,
    };
}

export function useBooksQuery() {
    return useQuery({
        queryKey: BOOKS_QUERY_KEY,
        queryFn: async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return [];

            const { data, error } = await supabase
                .from("user_bingo_cells")
                .select(USER_BOOK_CELLS_SELECT)
                .eq("completed", true)
                .not("book_title", "is", null)
                .eq("user_bingos.user_id", user.id)
                .order("read_at", { ascending: false });

            if (error) throw error;

            return (data as unknown as RawBookRow[]).map(mapBookRow);
        },
    });
}

export function useFriendBooksQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["books", "friend", friendId],
        enabled: !!friendId,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("user_bingo_cells")
                .select(USER_BOOK_CELLS_FIELDS)
                .eq("completed", true)
                .not("book_title", "is", null)
                .eq("user_bingos.user_id", friendId as string)
                .order("read_at", { ascending: false });

            if (error) throw error;

            return (data as unknown as RawBookRow[]).map(mapBookRow);
        },
    });
}
