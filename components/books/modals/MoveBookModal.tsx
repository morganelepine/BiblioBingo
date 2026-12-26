import { useState } from "react";
import { Alert } from "react-native";
import { useMoveBook } from "../../../hooks/bingos/useBingos";
import { useLetterWarning } from "../../../hooks/bingos/useLetterWarning";
import { useMoveJokerCard } from "../../../hooks/profile/useCards";
import { reportError } from "../../../lib/reportError";
import { BingoCell } from "../../../types";
import { CellPickerModal } from "./CellPickerModal";

type Props = {
    sourceCell: BingoCell | null;
    onClose: () => void;
};

export function MoveBookModal({ sourceCell, onClose }: Readonly<Props>) {
    const moveBook = useMoveBook();
    const getLetterWarning = useLetterWarning();
    const moveJokerCard = useMoveJokerCard();
    const [isMoving, setIsMoving] = useState(false);
    const isJoker = sourceCell?.completion_source === "joker";

    function handleSelectCell(targetCell: BingoCell) {
        if (!sourceCell) return;
        const targetLabel = targetCell.theme?.label ?? "cette case";
        const warning = isJoker
            ? undefined
            : getLetterWarning(targetCell, sourceCell);
        const question = isJoker
            ? `Déplacer le joker vers "${targetLabel}" ?`
            : `Déplacer "${sourceCell.book_title}" vers "${targetLabel}" ?`;

        Alert.alert(
            "Changer de case",
            warning ? `${warning}\n\n${question}` : question,
            [
                {
                    text: "Déplacer",
                    onPress: async () => {
                        setIsMoving(true);
                        try {
                            if (isJoker) {
                                await moveJokerCard.mutateAsync({
                                    sourceCell,
                                    targetCell,
                                });
                            } else {
                                await moveBook.mutateAsync({
                                    source: sourceCell,
                                    target: targetCell,
                                });
                            }
                            onClose();
                        } catch (error) {
                            reportError("Error moving book:", error);
                            Alert.alert(
                                "Erreur",
                                isJoker
                                    ? "Impossible de déplacer ce joker."
                                    : "Impossible de déplacer ce livre.",
                            );
                        } finally {
                            setIsMoving(false);
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }

    return (
        <CellPickerModal
            visible={sourceCell !== null}
            onClose={onClose}
            onSelectCell={handleSelectCell}
            isBusy={isMoving}
            isJoker={isJoker}
            bookReadAt={isJoker ? undefined : sourceCell?.read_at}
        />
    );
}
