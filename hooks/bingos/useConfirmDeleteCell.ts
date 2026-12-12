import { Alert } from "react-native";
import { reportError } from "../../lib/reportError";
import type { BingoCell } from "../../types";
import { useDeleteCell } from "./useBingos";

/** Asks, then unchecks the cell; its book goes back to the library. */
export function useConfirmDeleteCell() {
    const deleteCell = useDeleteCell();

    return (cell: BingoCell, onDeleted?: () => void) => {
        // Joker completions have no book attached — nothing to preserve.
        const hasBook = !!cell.book_title;
        Alert.alert(
            "Supprimer l'entrée",
            hasBook
                ? 'La case sera décochée et le livre déplacé dans l\'onglet "Lus" de ta bibli'
                : "La case sera décochée et le joker perdu",
            [
                {
                    text: "Supprimer",
                    onPress: async () => {
                        try {
                            await deleteCell.mutateAsync({ cell });
                            onDeleted?.();
                        } catch (error) {
                            reportError("Error deleting cell entry:", error);
                            Alert.alert(
                                "Erreur",
                                "Impossible de supprimer l'entrée.",
                            );
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    };
}
