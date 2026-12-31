import { useCallback } from "react";
import { ApiError } from "../../lib/api";
import { AppAlert } from "../../lib/appAlert";
import { showAppToast } from "../../lib/appToast";
import { formatLongDate } from "../../lib/date";
import { reportError } from "../../lib/reportError";
import { Bingo } from "../../types";
import { useArchiveCustomBingo } from "./useCustomGrids";

export function alertTooManyCustomGrids() {
    AppAlert.alert(
        "Déjà 5 grilles en cours",
        "Termine, archive ou supprime une de tes grilles perso pour faire de la place.",
    );
}

/** Asks, then archives an ongoing custom grid, or reopens it. */
export function useConfirmArchiveGrid() {
    const { mutateAsync, isPending } = useArchiveCustomBingo();

    // Stable: the grid's page sets its header from an effect that depends on it.
    const confirmArchive = useCallback((bingo: Pick<Bingo, "id" | "valid_until">) => {
        const until = bingo.valid_until
            ? `jusqu'au ${formatLongDate(bingo.valid_until)}`
            : "quand tu veux";
        AppAlert.alert(
            "Archiver la grille ?",
            `Elle ira avec tes grilles expirées, en gardant ses livres. Tu pourras la rouvrir ${until}.`,
            [
                {
                    text: "Archiver",
                    onPress: async () => {
                        try {
                            await mutateAsync({
                                bingoId: bingo.id,
                                archived: true,
                            });
                            showAppToast("Grille archivée");
                        } catch (error) {
                            reportError("Error archiving bingo:", error);
                            AppAlert.alert(
                                "Erreur",
                                "Impossible d'archiver cette grille.",
                            );
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }, [mutateAsync]);

    function confirmReopen(bingo: Pick<Bingo, "id" | "title">) {
        AppAlert.alert(
            "Rouvrir la grille ?",
            `Tu pourras de nouveau ajouter des livres à "${bingo.title}".`,
            [
                {
                    text: "Rouvrir",
                    onPress: async () => {
                        try {
                            await mutateAsync({
                                bingoId: bingo.id,
                                archived: false,
                            });
                            showAppToast("Grille rouverte");
                        } catch (error) {
                            if (
                                error instanceof ApiError &&
                                error.status === 409
                            ) {
                                alertTooManyCustomGrids();
                                return;
                            }
                            if (
                                error instanceof ApiError &&
                                error.status === 410
                            ) {
                                AppAlert.alert(
                                    "Grille terminée",
                                    "Sa date de fin est passée, elle ne peut plus être rouverte.",
                                );
                                return;
                            }
                            reportError("Error reopening bingo:", error);
                            AppAlert.alert(
                                "Erreur",
                                "Impossible de rouvrir cette grille.",
                            );
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }

    return { confirmArchive, confirmReopen, isPending };
}
