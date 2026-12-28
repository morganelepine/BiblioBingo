import { useState } from "react";
import { Alert } from "react-native";
import { useUseRecoCard } from "../../../hooks/profile/useCards";
import { reportError } from "../../../lib/reportError";
import { BingoCell, ThemeRecommendation } from "../../../types";
import { CellPickerModal } from "../../books/modals/CellPickerModal";
import { RecoRevealModal } from "./RecoRevealModal";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Back to the hand of cards, when played from there. */
    onBack?: () => void;
};

/** Grid → case picker for spending an available Reco card straight from the profile's Cards tab.
 * Reuses the same CellPickerModal flow PlayJokerModal uses,
 * but instead of completing the chosen case
 * it reveals the case's theme recommendation in a follow-up modal — see useUseRecoCard. */
export function PlayRecoModal({
    visible,
    onClose,
    onBack,
}: Readonly<Props>) {
    const useRecoCard = useUseRecoCard();
    const [reco, setReco] = useState<ThemeRecommendation | null>(null);

    async function handleSelectCell(cell: BingoCell) {
        try {
            const result = await useRecoCard.mutateAsync({
                themeId: cell.theme_id,
            });
            setReco(result);
        } catch (error) {
            reportError("Error using reco card:", error);
            Alert.alert(
                "Erreur",
                "Impossible d'obtenir une recommandation pour cette case.",
            );
        }
    }

    function handleCloseReveal() {
        setReco(null);
        onClose();
    }

    return (
        <>
            <CellPickerModal
                visible={visible && reco === null}
                onClose={onClose}
                onBack={onBack}
                onSelectCell={handleSelectCell}
                isBusy={useRecoCard.isPending}
                isReco
            />
            <RecoRevealModal reco={reco} onClose={handleCloseReveal} />
        </>
    );
}
