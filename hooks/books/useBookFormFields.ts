import { useRef, useState } from "react";
import { reportError } from "../../lib/reportError";
import type { CatalogueEntry } from "../../types";
import { useImportBook } from "./useBookCatalogue";

type BookFormSeed = {
    book_id?: string;
    book_title?: string;
    book_author?: string;
    cover_url?: string;
    book_rating?: number;
    book_note?: string;
    read_at?: string;
};

/** Local editable state for a "book form" (LogCellModal, AddUserBookModal) */
export function useBookFormFields() {
    const [bookTitle, setBookTitle] = useState("");
    const [bookAuthor, setBookAuthor] = useState("");
    const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined);
    const [rating, setRating] = useState(0);
    const [note, setNote] = useState("");
    const [readAt, setReadAt] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);
    const [showManual, setShowManual] = useState(false);
    const importBook = useImportBook();
    // The catalogue edition to save. A promise because the import of the picked
    // result starts on pick, so saving rarely waits for it.
    const catalogueBookId = useRef<Promise<string | null>>(
        Promise.resolve(null),
    );

    function reset(
        seed: BookFormSeed | null | undefined,
        showManualInitially: boolean,
    ) {
        catalogueBookId.current = Promise.resolve(seed?.book_id ?? null);
        setBookTitle(seed?.book_title ?? "");
        setBookAuthor(seed?.book_author ?? "");
        setCoverUrl(seed?.cover_url);
        setRating(seed?.book_rating ?? 0);
        setNote(seed?.book_note ?? "");
        setReadAt(seed?.read_at ? new Date(seed.read_at) : new Date());
        setShowPicker(false);
        setShowManual(showManualInitially);
    }

    function selectEntry(entry: CatalogueEntry) {
        setBookTitle(entry.title);
        setBookAuthor(entry.authors.join(", "));
        setCoverUrl(entry.cover_url ?? undefined);
        if (entry.book_id || !entry.ref) {
            catalogueBookId.current = Promise.resolve(entry.book_id);
            return;
        }
        // A failed import keeps the typed-in fields: the book is saved as free text.
        catalogueBookId.current = importBook.mutateAsync(entry.ref).then(
            (ids) => ids.book_id,
            (error) => {
                reportError("Error importing book:", error);
                return null;
            },
        );
    }

    /** Hand edits of the title or author: the book is no longer the catalogue's. */
    function detachFromCatalogue() {
        catalogueBookId.current = Promise.resolve(null);
        setCoverUrl(undefined);
    }

    /** The book_id to save, once the import of the picked result has settled. */
    function resolveBookId(): Promise<string | null> {
        return catalogueBookId.current;
    }

    return {
        bookTitle,
        setBookTitle,
        bookAuthor,
        setBookAuthor,
        coverUrl,
        rating,
        setRating,
        note,
        setNote,
        readAt,
        setReadAt,
        showPicker,
        setShowPicker,
        showManual,
        setShowManual,
        isImporting: importBook.isPending,
        reset,
        selectEntry,
        detachFromCatalogue,
        resolveBookId,
    };
}
