import { useKeepIdea } from "../../hooks/books/useKeepIdea";
import { useOpenBookPage } from "../../hooks/books/useOpenBookPage";
import { showAppToast } from "../../lib/appToast";
import type { BookRef } from "../../lib/stats";
import { ActionSheet, type SheetAction } from "../ui/ActionSheet";

type Props = {
    book: BookRef | null;
    onClose: () => void;
};

/** What to do with a friend's book: keep it to read, or open its page. */
export function FriendBookSheet({ book, onClose }: Readonly<Props>) {
    const { isInLibrary, keep, isPending } = useKeepIdea();
    const openBookPage = useOpenBookPage();

    async function handleKeep(kept: BookRef) {
        if (isPending) return;
        if (await keep(kept)) showAppToast("Ajouté à ta liste À lire");
    }

    const isKept = !!book && isInLibrary(book);
    const actions: SheetAction[] = [];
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
            onPress: () => openBookPage(book.book_id),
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
