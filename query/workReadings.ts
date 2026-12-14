import type { QueryClient, QueryKey } from "@tanstack/react-query";
import {
    BINGO_QUERY_KEY,
    BOOKS_QUERY_KEY,
    CATALOGUE_BOOK_QUERY_KEY,
    READ_GENRES_QUERY_KEY,
    USER_BOOKS_QUERY_KEY,
} from "./keys";
import type { Bingo, BookEntry, BookPage, UserBook } from "../types";

/**
 * After a reading changes. When `shared`, the API copied its rating and note
 * onto my other readings of the work: every list showing readings is stale,
 * except the one the caller already patched by hand.
 */
export function invalidateWorkReadings(
    queryClient: QueryClient,
    { shared, patched }: { shared: boolean; patched?: QueryKey },
) {
    void queryClient.invalidateQueries({ queryKey: CATALOGUE_BOOK_QUERY_KEY });
    void queryClient.invalidateQueries({
        queryKey: [...READ_GENRES_QUERY_KEY, "me"],
    });
    if (!shared) return;
    for (const queryKey of [
        BINGO_QUERY_KEY,
        BOOKS_QUERY_KEY,
        USER_BOOKS_QUERY_KEY,
    ]) {
        if (queryKey !== patched) {
            void queryClient.invalidateQueries({ queryKey });
        }
    }
}

/**
 * After rating the work from its page: the API set the rating on the readings
 * the page lists (cells, read library books). Patched in place rather than
 * refetching every grid and list; only the page refetches, for the community
 * average.
 */
export function patchWorkRating(
    queryClient: QueryClient,
    page: Pick<BookPage, "my_cells" | "my_user_books">,
    rating: number,
) {
    const cellIds = new Set(page.my_cells.map((cell) => cell.id));
    const userBookIds = new Set(
        page.my_user_books
            .filter((userBook) => userBook.status === "read")
            .map((userBook) => userBook.id),
    );
    queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (bingos) =>
        bingos?.map((bingo) =>
            bingo.cells.some((cell) => cell.id && cellIds.has(cell.id))
                ? {
                      ...bingo,
                      cells: bingo.cells.map((cell) =>
                          cell.id && cellIds.has(cell.id)
                              ? { ...cell, book_rating: rating }
                              : cell,
                      ),
                  }
                : bingo,
        ),
    );
    queryClient.setQueryData<BookEntry[]>(BOOKS_QUERY_KEY, (books) =>
        books?.map((book) =>
            cellIds.has(book.user_bingo_cell_id)
                ? { ...book, book_rating: rating }
                : book,
        ),
    );
    queryClient.setQueryData<UserBook[]>(USER_BOOKS_QUERY_KEY, (userBooks) =>
        userBooks?.map((userBook) =>
            userBookIds.has(userBook.id)
                ? { ...userBook, book_rating: rating }
                : userBook,
        ),
    );
    void queryClient.invalidateQueries({ queryKey: CATALOGUE_BOOK_QUERY_KEY });
}
