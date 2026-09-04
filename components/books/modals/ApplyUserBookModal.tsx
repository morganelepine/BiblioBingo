import { useState } from "react";
import { Alert } from "react-native";
import {
    useClearCellSuggestion,
    useSuggestCell,
    useUpdateCell,
} from "../../../hooks/bingos/useBingos";
import {
    useDeleteUserBook,
    useLinkUserBook,
} from "../../../hooks/books/useUserBooks";
import { reportError } from "../../../lib/reportError";
import { BingoCell, UserBook } from "../../../types";
import { CellPickerModal } from "./CellPickerModal";

type Props = {
    userBook: UserBook | null;
    onClose: () => void;
};

export function ApplyUserBookModal({ userBook, onClose }: Readonly<Props>) {
    const updateCell = useUpdateCell();
    const suggestCell = useSuggestCell();
    const clearCellSuggestion = useClearCellSuggestion();
    const deleteUserBook = useDeleteUserBook();
    const linkUserBook = useLinkUserBook();
    const [isApplying, setIsApplying] = useState(false);

    function handleSelectCell(targetCell: BingoCell) {
        if (!userBook) return;

        const consequence =
            userBook.status === "read"
                ? "\nCette case sera marquée comme complétée dans la grille"
                : "\nCe livre n'a pas encore été lu\u00A0: il sera juste suggéré sur cette case, qui restera à compléter";

        Alert.alert("Choisir cette case", `${consequence}`, [
            {
                text: "Confirmer",
                onPress: async () => {
                    setIsApplying(true);
                    try {
                        if (userBook.status === "read") {
                            // Already read: applying it completes the
                            // case right away, so the entry is consumed.
                            await updateCell.mutateAsync({
                                cell: targetCell,
                                completed: true,
                                book_title: userBook.book_title,
                                book_author: userBook.book_author ?? null,
                                book_rating: userBook.book_rating ?? null,
                                book_note: userBook.book_note ?? null,
                                cover_url: userBook.cover_url ?? null,
                                read_at: userBook.read_at ?? null,
                            });
                            await deleteUserBook.mutateAsync({
                                id: userBook.id,
                                status: userBook.status,
                                linked_cell_id: userBook.linked_cell_id,
                            });
                        } else {
                            // Not read yet: only pin it as a suggestion.
                            // The idea stays in "À lire" as pending —
                            // it's deleted once that case is actually
                            // completed (see useUpdateCell).
                            const previousCellId = userBook.linked_cell_id;
                            const cell = await suggestCell.mutateAsync({
                                cell: targetCell,
                                suggested_book_title: userBook.book_title,
                                suggested_book_author:
                                    userBook.book_author ?? null,
                                suggested_cover_url: userBook.cover_url ?? null,
                            });
                            await linkUserBook.mutateAsync({
                                id: userBook.id,
                                linked_cell_id: cell.id,
                            });
                            // Re-applying an idea already pinned elsewhere:
                            // clear its old cell so it doesn't keep showing
                            // the suggestion there too.
                            if (previousCellId && previousCellId !== cell.id) {
                                await clearCellSuggestion.mutateAsync({
                                    id: previousCellId,
                                });
                            }
                        }
                        onClose();
                    } catch (error) {
                        reportError(
                            "Error applying user book to a cell:",
                            error,
                        );
                        Alert.alert(
                            "Erreur",
                            "Impossible d'appliquer ce livre à une case.",
                        );
                    } finally {
                        setIsApplying(false);
                    }
                },
            },
            { text: "Annuler", style: "cancel" },
        ]);
    }

    return (
        <CellPickerModal
            visible={userBook !== null}
            onClose={onClose}
            onSelectCell={handleSelectCell}
            isBusy={isApplying}
            bookReadAt={
                userBook?.status === "read" ? userBook.read_at : undefined
            }
        />
    );
}
