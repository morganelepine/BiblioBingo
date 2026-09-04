import { useState } from "react";
import { Alert } from "react-native";
import { useUpdateCell, useDeleteCell } from "../../../hooks/bingos/useBingos";
import { useMoveJokerCard } from "../../../hooks/profile/useCards";
import { reportError } from "../../../lib/reportError";
import { BingoCell } from "../../../types";
import { CellPickerModal } from "./CellPickerModal";

type Props = {
    sourceCell: BingoCell | null;
    onClose: () => void;
};

export function MoveBookModal({ sourceCell, onClose }: Readonly<Props>) {
    const updateCell = useUpdateCell();
    const deleteCell = useDeleteCell();
    const moveJokerCard = useMoveJokerCard();
    const [isMoving, setIsMoving] = useState(false);
    const isJoker = sourceCell?.completion_source === "joker";

    function handleSelectCell(targetCell: BingoCell) {
        if (!sourceCell) return;
        const targetLabel = targetCell.themes?.label ?? "cette case";

        Alert.alert(
            "Changer de case",
            isJoker
                ? `Déplacer le joker vers "${targetLabel}" ?`
                : `Déplacer "${sourceCell.book_title}" vers "${targetLabel}" ?`,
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
                                await updateCell.mutateAsync({
                                    cell: targetCell,
                                    completed: true,
                                    book_title: sourceCell.book_title,
                                    book_author: sourceCell.book_author ?? null,
                                    book_rating: sourceCell.book_rating ?? null,
                                    book_note: sourceCell.book_note ?? null,
                                    cover_url: sourceCell.cover_url ?? null,
                                    read_at: sourceCell.read_at ?? null,
                                });
                                await deleteCell.mutateAsync({
                                    cell: sourceCell,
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
