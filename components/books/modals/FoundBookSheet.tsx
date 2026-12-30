import { useKeepIdea } from "../../../hooks/books/useKeepIdea";
import { useOpenBookPage } from "../../../hooks/books/useOpenBookPage";
import { showAppToast } from "../../../lib/appToast";
import type { BookRef } from "../../../lib/stats";
import { ActionSheet, type SheetAction } from "../../ui/ActionSheet";

type Props = {
    book: BookRef | null;
    onClose: () => void;
    /** Logs the book as read, where the sheet is opened from a cell. */
    onPick?: () => void;
    /** Closes the modal hosting the sheet before leaving the screen. */
    onNavigate?: () => void;
};

/** What to do with a book found through other readers: log it, keep it to
 * read, or open its page. */
export function FoundBookSheet({
    book,
    onClose,
    onPick,
    onNavigate,
}: Readonly<Props>) {
    const { isInLibrary, keep, isPending } = useKeepIdea();
    const openBookPage = useOpenBookPage();

    async function handleKeep(kept: BookRef) {
        if (isPending) return;
        if (await keep(kept)) showAppToast("Ajouté à ta liste À lire");
    }

    const isKept = !!book && isInLibrary(book);
    const actions: SheetAction[] = [];
    if (book && onPick) {
        actions.push({
            label: "Je l'ai lu pour cette case",
            icon: "checkmark-circle-outline",
            onPress: onPick,
        });
    }
    if (book && !isKept) {
        actions.push({
            label: "Ajouter à ma liste À lire",
            icon: "bookmark-outline",
            onPress: () => void handleKeep(book),
        });
    }
    // A free-text book has no page.
    if (book?.book_id) {
        actions.push({
            label: "Voir la fiche du livre",
            icon: "book-outline",
            onPress: () => {
                onNavigate?.();
                openBookPage(book.book_id);
            },
        });
    }

    return (
        <ActionSheet
            visible={book !== null}
            title={book?.book_title ?? ""}
            note={isKept ? "✓ Déjà dans ta bibliothèque" : undefined}
            actions={actions}
            onClose={onClose}
        />
    );
}
