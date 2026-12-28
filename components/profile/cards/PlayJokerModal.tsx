import { useConfirmUseJokerCard } from "../../../hooks/profile/useCards";
import { BingoCell } from "../../../types";
import { CellPickerModal } from "../../books/modals/CellPickerModal";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Back to the hand of cards, when played from there. */
    onBack?: () => void;
};

/** Grid → empty case picker for spending an available Joker straight from
 * the profile's Cards tab. Reuses the same CellPickerModal flow
 * MoveBookModal uses to relocate an already-placed joker, and the same
 * confirm-then-spend flow LogCellModal uses for a cell already picked by
 * the user (useConfirmUseJokerCard) — here a fresh card is consumed once a
 * grid and cell are chosen. */
export function PlayJokerModal({
    visible,
    onClose,
    onBack,
}: Readonly<Props>) {
    const { confirm, isPending } = useConfirmUseJokerCard();

    function handleSelectCell(cell: BingoCell) {
        confirm(cell, onClose);
    }

    return (
        <CellPickerModal
            visible={visible}
            onClose={onClose}
            onBack={onBack}
            onSelectCell={handleSelectCell}
            isBusy={isPending}
            isJoker
        />
    );
}
