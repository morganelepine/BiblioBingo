import { useState } from "react";

type BookFormSeed = {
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

    function reset(
        seed: BookFormSeed | null | undefined,
        showManualInitially: boolean,
    ) {
        setBookTitle(seed?.book_title ?? "");
        setBookAuthor(seed?.book_author ?? "");
        setCoverUrl(seed?.cover_url);
        setRating(seed?.book_rating ?? 0);
        setNote(seed?.book_note ?? "");
        setReadAt(seed?.read_at ? new Date(seed.read_at) : new Date());
        setShowPicker(false);
        setShowManual(showManualInitially);
    }

    return {
        bookTitle,
        setBookTitle,
        bookAuthor,
        setBookAuthor,
        coverUrl,
        setCoverUrl,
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
        reset,
    };
}
