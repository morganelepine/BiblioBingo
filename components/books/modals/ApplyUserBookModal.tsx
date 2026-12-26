import { Alert } from "react-native";
import { useApplyUserBook } from "../../../hooks/bingos/useBingos";
import { useLetterWarning } from "../../../hooks/bingos/useLetterWarning";
import { reportError } from "../../../lib/reportError";
import { BingoCell, UserBook } from "../../../types";
import { CellPickerModal } from "./CellPickerModal";

type Props = {
    userBook: UserBook | null;
    onClose: () => void;
};

export function ApplyUserBookModal({ userBook, onClose }: Readonly<Props>) {
    const applyUserBook = useApplyUserBook();
    const getLetterWarning = useLetterWarning();

    function handleSelectCell(targetCell: BingoCell) {
        if (!userBook) return;

        const consequence =
            userBook.status === "read"
                ? "\nCette case sera marquée comme complétée dans la grille"
                : "\nCe livre n'a pas encore été lu\u00A0: il sera juste suggéré sur cette case, qui restera à compléter";

        const warning = getLetterWarning(targetCell, userBook);
        const message = warning ? `${warning}\n${consequence}` : consequence;

        Alert.alert("Choisir cette case", message, [
            {
                text: "Confirmer",
                onPress: async () => {
                    try {
                        // Read: completes the cell and leaves the library.
                        // Idea: pinned as a suggestion until the cell is completed.
                        await applyUserBook.mutateAsync({
                            userBook,
                            cell: targetCell,
                        });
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
            isBusy={applyUserBook.isPending}
            bookReadAt={
                userBook?.status === "read" ? userBook.read_at : undefined
            }
        />
    );
}
