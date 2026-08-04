import { useState } from "react";
import { useUpdateCell, useDeleteCell } from "../../hooks/useBingos";
import { AppAlert } from "../../lib/appAlert";
import { reportError } from "../../lib/reportError";
import { BingoCell } from "../../types";
import { CellPickerModal } from "./CellPickerModal";

type Props = {
    sourceCell: BingoCell | null;
    onClose: () => void;
};

export function MoveBookModal({ sourceCell, onClose }: Readonly<Props>) {
    const updateCell = useUpdateCell();
    const deleteCell = useDeleteCell();
    const [isMoving, setIsMoving] = useState(false);

    function handleSelectCell(targetCell: BingoCell) {
        if (!sourceCell) return;

        AppAlert.alert(
            "Changer de case",
            `Déplacer « ${sourceCell.book_title} » vers « ${
                targetCell.themes?.label ?? "cette case"
            } » ?`,
            [
                {
                    text: "Déplacer",
                    onPress: async () => {
                        setIsMoving(true);
                        try {
                            await updateCell.mutateAsync({
                                cell: targetCell,
                                completed: true,
                                book_title: sourceCell.book_title,
                                book_author: sourceCell.book_author ?? null,
                                book_rating: sourceCell.book_rating ?? null,
                                cover_url: sourceCell.cover_url ?? null,
                                read_at: sourceCell.read_at ?? null,
                            });
                            await deleteCell.mutateAsync({
                                cell: sourceCell,
                            });
                            onClose();
                        } catch (error) {
                            reportError("Error moving book:", error);
                            AppAlert.alert(
                                "Erreur",
                                "Impossible de déplacer ce livre.",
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
        />
    );
}
