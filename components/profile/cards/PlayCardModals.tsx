import type { ComponentType } from "react";
import { PlayFlashbackCardModal } from "./PlayFlashbackCardModal";
import { PlayGridCardModal } from "./PlayGridCardModal";
import { PlayJokerModal } from "./PlayJokerModal";
import { PlayLateCardModal } from "./PlayLateCardModal";
import { PlayRecoModal } from "./PlayRecoModal";
import { PlaySwapModal } from "./PlaySwapModal";

type PlayModal = ComponentType<{
    visible: boolean;
    onClose: () => void;
    onBack?: () => void;
}>;

// card_type.code → the window that plays the card.
const PLAY_MODALS: Record<string, PlayModal> = {
    joker: PlayJokerModal,
    reco: PlayRecoModal,
    grid: PlayGridCardModal,
    late: PlayLateCardModal,
    flashback: PlayFlashbackCardModal,
    swap: PlaySwapModal,
};

export const isPlayable = (code: string) => code in PLAY_MODALS;

type Props = {
    /** The card being played, if any. */
    code: string | null;
    onClose: () => void;
    onBack?: () => void;
};

export function PlayCardModals({ code, onClose, onBack }: Readonly<Props>) {
    return Object.entries(PLAY_MODALS).map(([modalCode, Modal]) => (
        <Modal
            key={modalCode}
            visible={code === modalCode}
            onClose={onClose}
            onBack={onBack}
        />
    ));
}
