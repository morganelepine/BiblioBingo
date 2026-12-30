import { AppAlert } from "../../lib/appAlert";
import { reportError } from "../../lib/reportError";
import { type BookRef, isSameBook } from "../../lib/stats";
import { useBooksQuery } from "./useBooks";
import { useAddUserBook, useUserBooksQuery } from "./useUserBooks";

/** Keeps a book found elsewhere (a friend's, a reco) in the "À lire" list. */
export function useKeepIdea() {
    const { data: gridBooks } = useBooksQuery();
    const { data: userBooks } = useUserBooksQuery();
    const addUserBook = useAddUserBook();

    const isInLibrary = (book: BookRef) =>
        [...(userBooks ?? []), ...(gridBooks ?? [])].some((mine) =>
            isSameBook(mine, book),
        );

    /** Whether the book was added; a failure is already shown to the user. */
    async function keep(book: BookRef): Promise<boolean> {
        try {
            await addUserBook.mutateAsync({
                status: "idea",
                book_id: book.book_id,
                book_title: book.book_title,
                book_author: book.book_author,
                cover_url: book.cover_url,
            });
            return true;
        } catch (error) {
            reportError("Error keeping a book to read:", error);
            AppAlert.alert("Erreur", "Impossible d'ajouter ce livre.");
            return false;
        }
    }

    return { isInLibrary, keep, isPending: addUserBook.isPending };
}
