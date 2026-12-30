import { useSwapDraw } from "../../../hooks/profile/useSwapDraw";
import { CellPickerModal } from "../../books/modals/CellPickerModal";
import { SwapDrawModal } from "./SwapDrawModal";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Back to the hand of cards, when played from there. */
    onBack?: () => void;
};

/** Grid → case picker, then the draw of its new theme. */
export function PlaySwapModal({
    visible,
    onClose,
    onBack,
}: Readonly<Props>) {
    const { start, isDrawing, sheet } = useSwapDraw({
        onKept: onClose,
        onCancel: onClose,
    });

    return (
        <>
            <CellPickerModal
                visible={visible && sheet.reel === null}
                onClose={onClose}
                onBack={onBack}
                onSelectCell={start}
                isBusy={isDrawing}
                isSwap
            />
            <SwapDrawModal {...sheet} />
        </>
    );
}
