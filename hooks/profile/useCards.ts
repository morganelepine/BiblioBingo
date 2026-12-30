import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { Alert } from "react-native";
import { api } from "../../lib/api";
import { showAppToast } from "../../lib/appToast";
import { reportError } from "../../lib/reportError";
import {
    CellRef,
    emptyCachedCell,
    SavedCellRow,
    swapCachedTheme,
    useAddThematicBingo,
    useOnCellSaved,
    useExtendExpiredBingo,
    usePlayFlashbackCard,
} from "../bingos/useBingos";
import { useLetterWarning } from "../bingos/useLetterWarning";
import {
    Bingo,
    BingoCell,
    CardType,
    SwapTheme,
    ThematicTemplate,
    Theme,
    ThemeRecommendation,
    UsedOnTheme,
    UserBook,
    UserCard,
} from "../../types";
import { CardTypeFill } from "../../constants/theme";
import { seededShuffle } from "../../lib/shuffle";
import { USER_BOOKS_QUERY_KEY } from "../../query/keys";
import { PERSISTED_QUERY } from "../../query/persistence";
import { useAuth } from "../useAuth";

export const CARDS_QUERY_KEY = ["cards"] as const;

/** All cards (available and used) belonging to the current user. */
export function useCardsQuery() {
    const { user } = useAuth();
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: CARDS_QUERY_KEY,
        enabled: !!user,
        queryFn: () => api<UserCard[]>("GET", "/me/cards"),
    });
}

/** Full card type catalogue (public read, RLS-unrestricted) */
export function useAllCardTypesQuery() {
    return useQuery({
        queryKey: ["cards", "catalogue"],
        queryFn: () => api<CardType[]>("GET", "/cards"),
    });
}

function countAvailable(cards: UserCard[] | undefined, code: string): number {
    return (cards ?? []).filter(
        (c) =>
            c.status === "available" &&
            c.card_type.code === code &&
            !c.card_type.coming_soon,
    ).length;
}

export type AvailableCard = { cardType: CardType; count: number };

/** The cards left to play, one entry per type, in the order of the hand. */
export function useAvailableCards(): AvailableCard[] {
    const { data: cards } = useCardsQuery();
    return useMemo(() => {
        const byCode = new Map<string, AvailableCard>();
        for (const { status, card_type } of cards ?? []) {
            if (status !== "available" || card_type.coming_soon) continue;
            const entry = byCode.get(card_type.code);
            if (entry) entry.count += 1;
            else byCode.set(card_type.code, { cardType: card_type, count: 1 });
        }
        const order = Object.keys(CardTypeFill);
        return [...byCode.values()].sort(
            (a, b) =>
                order.indexOf(a.cardType.code) - order.indexOf(b.cardType.code),
        );
    }, [cards]);
}

/** What a reco card already revealed for this theme, if one was spent on it. */
export function useRevealedReco(themeId: string): UsedOnTheme | undefined {
    const { data: cards } = useCardsQuery();
    // A swap card is spent on a theme too, but reveals nothing.
    return cards?.find(
        (card) =>
            card.card_type.code === "reco" &&
            card.used_on_theme_id === themeId,
    )?.used_on_theme;
}

export function useAvailableRecoCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "reco");
}

export function useAvailableJokerCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "joker");
}

export function useAvailableGridCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "grid");
}

export function useAvailableLateCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "late");
}

export function useAvailableFlashbackCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "flashback");
}

export function useAvailableSwapCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "swap");
}

export function useJokerCardType(): CardType | undefined {
    const { data: cards } = useCardsQuery();
    return cards?.find((c) => c.card_type.code === "joker")?.card_type;
}

type UseRecoCardInput = {
    themeId: string;
};

/**
 * Spends one available Reco card to reveal a theme's book recommendation.
 * Unlike the Joker, this never touches the grid and the cell stays open
 */
export function useUseRecoCard() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ themeId }: UseRecoCardInput) =>
            api<ThemeRecommendation>("POST", "/cards/reco/use", {
                theme_id: themeId,
            }),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY });
        },
    });
}

export function useConfirmUseRecoCard() {
    const recoCard = useUseRecoCard();
    const recoCount = useAvailableRecoCardCount();

    function confirm(cell: Pick<BingoCell, "theme_id" | "theme">) {
        const remaining = recoCount - 1;
        const message = `Tu vas découvrir une idée de livre pour la case "${cell.theme?.label ?? "Case"}".\n${
            remaining > 0
                ? `Il te restera encore ${remaining} carte${remaining > 1 ? "s" : ""} "Coup de pouce".`
                : 'C\'est ta dernière carte "Coup de pouce".'
        }`;

        Alert.alert("Utiliser une carte Coup de pouce ?", message, [
            { text: "Annuler", style: "cancel" },
            {
                text: "Découvrir",
                onPress: async () => {
                    try {
                        await recoCard.mutateAsync({ themeId: cell.theme_id });
                    } catch (error) {
                        reportError("Error using reco card:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible d'obtenir une recommandation pour cette case.",
                        );
                    }
                },
            },
        ]);
    }

    return { confirm, isPending: recoCard.isPending, reco: recoCard.data };
}

/** Every theme a cell can be swapped to, in a random order: drawing again is
 * then instant and only repeats once they have all been seen. */
export function useDrawSwapThemes() {
    return useMutation({
        mutationFn: async ({ cell }: { cell: CellRef }) => {
            const themes = await api<SwapTheme[]>(
                "GET",
                `/cards/swap/themes?user_bingo_id=${cell.user_bingo_id}&position=${cell.position}`,
            );
            return seededShuffle(themes, Math.floor(Math.random() * 2 ** 32));
        },
    });
}

/** Spends one available "swap" (Bonne pioche) card to give an empty cell another theme. */
export function useUseSwapCard() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ cell, themeId }: { cell: CellRef; themeId: string }) =>
            api<Theme>("POST", "/cards/swap/use", {
                user_bingo_id: cell.user_bingo_id,
                position: cell.position,
                theme_id: themeId,
            }),
        onSuccess: (theme, { cell }) => {
            swapCachedTheme(queryClient, cell, theme);
            void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY });
            void queryClient.invalidateQueries({
                queryKey: USER_BOOKS_QUERY_KEY,
            });
        },
    });
}

type UseJokerCardInput = {
    cell: CellRef;
};

/**
 * Spends one available Joker to mark a cell as completed without a book.
 * Takes (grid, position) rather than the cell's id, since most cells have no row yet;
 * the server takes the theme from the template.
 */
export function useUseJokerCard() {
    const queryClient = useQueryClient();
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: ({ cell }: UseJokerCardInput) =>
            api<SavedCellRow>("POST", "/cards/joker/use", {
                user_bingo_id: cell.user_bingo_id,
                position: cell.position,
            }),
        onSuccess: (saved, { cell }) => {
            void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY });
            // Also evaluates badges: a joker can complete a grid (Bingo) or a category (Caméléon).
            onCellSaved(saved, cell);
        },
    });
}

export function useConfirmUseJokerCard() {
    const useJokerCard = useUseJokerCard();
    const jokerCount = useAvailableJokerCount();

    function confirm(
        cell: Pick<
            BingoCell,
            "user_bingo_id" | "position" | "theme_id" | "theme"
        >,
        onSuccess: () => void,
    ) {
        const label = cell.theme?.label ?? "cette case";
        const remaining = jokerCount - 1;
        const message = `La case "${label}" sera cochée sans lecture associée.\n${
            remaining > 0
                ? `Il te restera encore ${remaining} joker${remaining > 1 ? "s" : ""}.`
                : 'C\'est ton dernier "Joker".'
        }`;

        Alert.alert("Utiliser un Joker ?", message, [
            { text: "Annuler", style: "cancel" },
            {
                text: "Utiliser",
                onPress: async () => {
                    try {
                        await useJokerCard.mutateAsync({ cell });
                        onSuccess();
                        showAppToast("Carte Joker jouée");
                    } catch (error) {
                        reportError("Error using joker card:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible d'utiliser le joker.",
                        );
                    }
                },
            },
        ]);
    }

    return { confirm, isPending: useJokerCard.isPending };
}

export function useConfirmUseGridCard() {
    const addThematic = useAddThematicBingo();
    const gridCardCount = useAvailableGridCardCount();

    function confirm(template: ThematicTemplate, onSuccess: () => void) {
        const remaining = gridCardCount - 1;
        const message = `La grille "${template.title}" sera débloquée avant sa date de sortie.\n${
            remaining > 0
                ? `Il te restera encore ${remaining} carte${remaining > 1 ? "s" : ""} "Avant-première".`
                : 'C\'est ta dernière carte "Avant-première".'
        }`;

        Alert.alert("Débloquer la grille en avant-première ?", message, [
            { text: "Annuler", style: "cancel" },
            {
                text: "Débloquer",
                onPress: async () => {
                    try {
                        await addThematic.mutateAsync({
                            templateId: template.id,
                            useGridCard: true,
                        });
                        onSuccess();
                        showAppToast("Carte Avant-première jouée");
                    } catch (error) {
                        reportError("Error using grid card:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible de débloquer cette grille.",
                        );
                    }
                },
            },
        ]);
    }

    return { confirm, isPending: addThematic.isPending };
}

export function useConfirmUseLateCard() {
    const extendBingo = useExtendExpiredBingo();
    const lateCardCount = useAvailableLateCardCount();

    function confirm(
        bingo: Pick<Bingo, "id" | "title">,
        onSuccess?: () => void,
    ) {
        const remaining = lateCardCount - 1;
        const message = `La grille "${bingo.title}" sera rouverte pendant 1 mois.
${
    remaining > 0
        ? `Il te restera encore ${remaining} carte${remaining > 1 ? "s" : ""} "Retardataire".`
        : 'C\'est ta dernière carte "Retardataire".'
}`;

        Alert.alert("Rouvrir la grille ?", message, [
            { text: "Annuler", style: "cancel" },
            {
                text: "Rouvrir",
                onPress: async () => {
                    try {
                        await extendBingo.mutateAsync({
                            userBingoId: bingo.id,
                        });
                        onSuccess?.();
                        showAppToast("Carte Retardataire jouée");
                    } catch (error) {
                        reportError("Error using late card:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible de rouvrir cette grille.",
                        );
                    }
                },
            },
        ]);
    }

    return { confirm, isPending: extendBingo.isPending };
}

export function useConfirmUseFlashbackCard() {
    const playFlashback = usePlayFlashbackCard();
    const flashbackCardCount = useAvailableFlashbackCardCount();
    const getLetterWarning = useLetterWarning();

    function confirm(
        userBook: Pick<UserBook, "id" | "book_title" | "book_author">,
        cell: Pick<BingoCell, "user_bingo_id" | "position" | "theme">,
        onSuccess: () => void,
    ) {
        const remaining = flashbackCardCount - 1;
        const label = cell.theme?.label ?? "Case";
        const warning = getLetterWarning(cell, userBook);
        const message = `${warning ? `${warning}\n\n` : ""}"${userBook.book_title}" sera placé sur la case "${label}".
${
    remaining > 0
        ? `Il te restera encore ${remaining} carte${remaining > 1 ? "s" : ""} "Flashback".`
        : 'C\'est ta dernière carte "Flashback".'
}`;

        Alert.alert("Utiliser un Flashback ?", message, [
            { text: "Annuler", style: "cancel" },
            {
                text: "Placer",
                onPress: async () => {
                    try {
                        await playFlashback.mutateAsync({ userBook, cell });
                        onSuccess();
                        showAppToast("Carte Flashback jouée");
                    } catch (error) {
                        reportError("Error using flashback card:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible de placer ce livre sur cette case.",
                        );
                    }
                },
            },
        ]);
    }

    return { confirm, isPending: playFlashback.isPending };
}

type UseMoveJokerCardInput = {
    sourceCell: Pick<BingoCell, "id" | "user_bingo_id" | "position">;
    targetCell: CellRef;
};

export function useMoveJokerCard() {
    const queryClient = useQueryClient();
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: ({ sourceCell, targetCell }: UseMoveJokerCardInput) =>
            api<SavedCellRow>("POST", "/cards/joker/move", {
                source_cell_id: sourceCell.id,
                user_bingo_id: targetCell.user_bingo_id,
                position: targetCell.position,
            }),
        onSuccess: (saved, { sourceCell, targetCell }) => {
            emptyCachedCell(queryClient, sourceCell);
            void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY });
            onCellSaved(saved, targetCell);
        },
    });
}
