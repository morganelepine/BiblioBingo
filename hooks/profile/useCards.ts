import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { pick } from "../../lib/pick";
import { reportError } from "../../lib/reportError";
import { supabase } from "../../lib/supabase";
import {
    BINGO_QUERY_KEY,
    useAddThematicBingo,
    useExtendExpiredBingo,
    usePlayFlashbackCard,
} from "../bingos/useBingos";
import {
    Bingo,
    BingoCell,
    CardStatus,
    CardType,
    ThematicTemplate,
    ThemeRecommendation,
    UserBook,
    UserCard,
} from "../../types";

export const CARDS_QUERY_KEY = ["cards"] as const;

const USER_CARDS_SELECT =
    "id, status, used_at, used_on_user_bingo_cell_id, used_on_theme_id, used_on_grid_id, granted_reason, " +
    "cards(id, code, label, description, icon, coming_soon), " +
    "used_on_theme:themes!used_on_theme_id(label, recommended_book_title, recommended_book_author), " +
    "used_on_cell:user_bingo_cells!used_on_user_bingo_cell_id(position, themes(label), user_bingos(title)), " +
    "used_on_grid:bingo_templates!used_on_grid_id(title)";

type RawCardType = CardType | CardType[] | null;

type RawUsedOnTheme =
    | {
          label: string;
          recommended_book_title: string | null;
          recommended_book_author: string | null;
      }
    | Array<{
          label: string;
          recommended_book_title: string | null;
          recommended_book_author: string | null;
      }>
    | null;

type RawThemeLabel = { label: string } | { label: string }[] | null;
type RawBingoTitle = { title: string } | { title: string }[] | null;

type RawUsedOnCell =
    | {
          position: number;
          themes: RawThemeLabel;
          user_bingos: RawBingoTitle;
      }
    | Array<{
          position: number;
          themes: RawThemeLabel;
          user_bingos: RawBingoTitle;
      }>
    | null;

type RawUsedOnGrid = { title: string } | { title: string }[] | null;

type RawUserCardRow = {
    id: string;
    status: CardStatus;
    used_at?: string;
    used_on_user_bingo_cell_id?: string;
    used_on_theme_id?: string;
    used_on_grid_id?: string;
    granted_reason?: string | null;
    cards: RawCardType;
    used_on_theme: RawUsedOnTheme;
    used_on_cell: RawUsedOnCell;
    used_on_grid: RawUsedOnGrid;
};

function mapUserCardRow(row: RawUserCardRow): UserCard | undefined {
    const card_type = pick(row.cards);
    if (!card_type) return undefined;

    const theme = pick(row.used_on_theme);
    const cell = pick(row.used_on_cell);
    const cellTheme = cell ? pick(cell.themes) : undefined;
    const cellBingo = cell ? pick(cell.user_bingos) : undefined;
    const grid = pick(row.used_on_grid);

    return {
        id: row.id,
        status: row.status,
        used_at: row.used_at,
        used_on_user_bingo_cell_id: row.used_on_user_bingo_cell_id,
        used_on_theme_id: row.used_on_theme_id,
        used_on_theme: theme
            ? {
                  label: theme.label,
                  recommended_book_title:
                      theme.recommended_book_title ?? undefined,
                  recommended_book_author:
                      theme.recommended_book_author ?? undefined,
              }
            : undefined,
        used_on_cell:
            cell && cellBingo
                ? {
                      position: cell.position,
                      theme_label: cellTheme?.label,
                      bingo_title: cellBingo.title,
                  }
                : undefined,
        used_on_grid_id: row.used_on_grid_id,
        used_on_grid: grid ? { title: grid.title } : undefined,
        granted_reason: row.granted_reason,
        card_type,
    };
}

/** All cards (available and used) belonging to the current user. */
export function useCardsQuery() {
    return useQuery({
        queryKey: CARDS_QUERY_KEY,
        queryFn: async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return [];

            const { data, error } = await supabase
                .from("user_cards")
                .select(USER_CARDS_SELECT)
                .eq("user_id", user.id)
                .order("created_at", { ascending: true });

            if (error) throw error;

            return (data as unknown as RawUserCardRow[])
                .map(mapUserCardRow)
                .filter((c): c is UserCard => c !== undefined);
        },
    });
}

/** Full card type catalogue (public read, RLS-unrestricted) */
export function useAllCardTypesQuery() {
    return useQuery({
        queryKey: ["cards", "catalogue"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("cards")
                .select("id, code, label, description, icon, coming_soon")
                .order("created_at", { ascending: true });

            if (error) throw error;

            return data as CardType[];
        },
    });
}

function countAvailable(cards: UserCard[] | undefined, code: string): number {
    return (cards ?? []).filter(
        (c) => c.status === "available" && c.card_type.code === code,
    ).length;
}

/** How many Jokers the current user still has available, for the UI badge. */
export function useAvailableJokerCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "joker");
}

/** How many "grid" (avant-première) cards the current user still has available. */
export function useAvailableGridCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "grid");
}

/** How many "late" (retardataire) cards the current user still has available. */
export function useAvailableLateCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "late");
}

/** How many "flashback" cards the current user still has available. */
export function useAvailableFlashbackCardCount(): number {
    const { data: cards } = useCardsQuery();
    return countAvailable(cards, "flashback");
}

/**
 * The Joker card type's catalogue info (label, description, icon), for the
 * "what's this?" explainer — e.g. tapping the joker badge in the bingo
 * header. Read off whichever card the user has, since card_type is static
 * per code rather than per instance.
 */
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
        mutationFn: async ({ themeId }: UseRecoCardInput) => {
            const { data, error } = await supabase
                .rpc("use_reco_card", { p_theme_id: themeId })
                .single();
            if (error) throw error;
            return data as ThemeRecommendation;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY });
        },
    });
}

type UseJokerCardInput = {
    cell: Pick<BingoCell, "user_bingo_id" | "position" | "theme_id">;
};

/**
 * Spends one available Joker to mark a cell as completed without a book.
 * Takes (grid, position, theme) rather than the cell's id, since most cells have no row yet —
 * the RPC creates it lazily, same as useUpdateCell.
 */
export function useUseJokerCard() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ cell }: UseJokerCardInput) => {
            const { data, error } = await supabase.rpc("use_joker_card", {
                p_user_bingo_id: cell.user_bingo_id,
                p_position: cell.position,
                p_theme_id: cell.theme_id,
            });
            if (error) throw error;
            return data as string;
        },
        onSuccess: (newCellId, { cell }) => {
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.map((bingo) => {
                    if (bingo.id !== cell.user_bingo_id) return bingo;
                    return {
                        ...bingo,
                        cells: bingo.cells.map((c) =>
                            c.position === cell.position
                                ? {
                                      ...c,
                                      id: newCellId,
                                      completed: true,
                                      completion_source: "joker" as const,
                                  }
                                : c,
                        ),
                    };
                }),
            );
            queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY });
        },
    });
}

/**
 * The "Utiliser un Joker ?" confirm-then-spend flow,
 * shared by LogCellModal (a joker button on a cell already picked by the user)
 * and PlayJokerModal (grid → cell picker from the profile Cards tab)
 * Same confirmation dialog, same message, and same error handling
 * regardless of which flow led to the target cell.
 */
export function useConfirmUseJokerCard() {
    const useJokerCard = useUseJokerCard();
    const jokerCount = useAvailableJokerCount();

    function confirm(
        cell: Pick<
            BingoCell,
            "user_bingo_id" | "position" | "theme_id" | "themes"
        >,
        onSuccess: () => void,
    ) {
        const label = cell.themes?.label ?? "cette case";
        const remaining = jokerCount - 1;
        const message = `La case "${label}" sera cochée sans lecture associée.\n${
            remaining > 0
                ? `Il te restera encore ${remaining} joker${remaining > 1 ? "s" : ""}.`
                : 'C\'est ton dernier "Joker".'
        }`;

        Alert.alert("Utiliser un Joker ?", message, [
            {
                text: "Utiliser",
                onPress: async () => {
                    try {
                        await useJokerCard.mutateAsync({ cell });
                        onSuccess();
                    } catch (error) {
                        reportError("Error using joker card:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible d'utiliser le joker.",
                        );
                    }
                },
            },
            { text: "Annuler", style: "cancel" },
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
        onSuccess: () => void,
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
                        onSuccess();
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

    function confirm(
        userBook: Pick<UserBook, "id" | "book_title">,
        cell: Pick<BingoCell, "user_bingo_id" | "position" | "themes">,
        onSuccess: () => void,
    ) {
        const remaining = flashbackCardCount - 1;
        const label = cell.themes?.label ?? "Case";
        const message = `"${userBook.book_title}" sera placé sur la case "${label}".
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
    targetCell: Pick<BingoCell, "user_bingo_id" | "position" | "theme_id">;
};

/**
 * Moves a joker-completed cell to another (empty) cell. Goes through the
 * move_joker_card RPC rather than a plain update+delete from the client:
 * the source cell's row has to be deleted to free up its position, and
 * user_cards.used_on_user_bingo_cell_id references that row ON DELETE SET
 * NULL — deleting it client-side would silently orphan the spent card's
 * audit trail. The RPC repoints it at the new cell first.
 */
export function useMoveJokerCard() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            sourceCell,
            targetCell,
        }: UseMoveJokerCardInput) => {
            const { data, error } = await supabase.rpc("move_joker_card", {
                p_source_cell_id: sourceCell.id,
                p_target_user_bingo_id: targetCell.user_bingo_id,
                p_target_position: targetCell.position,
                p_target_theme_id: targetCell.theme_id,
            });
            if (error) throw error;
            return data as string;
        },
        onSuccess: (newCellId, { sourceCell, targetCell }) => {
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.map((bingo) => {
                    if (
                        bingo.id !== sourceCell.user_bingo_id &&
                        bingo.id !== targetCell.user_bingo_id
                    ) {
                        return bingo;
                    }
                    return {
                        ...bingo,
                        cells: bingo.cells.map((c) => {
                            if (
                                bingo.id === sourceCell.user_bingo_id &&
                                c.position === sourceCell.position
                            ) {
                                return {
                                    ...c,
                                    id: `${bingo.id}-${c.position}`,
                                    completed: false,
                                    completion_source: undefined,
                                };
                            }
                            if (
                                bingo.id === targetCell.user_bingo_id &&
                                c.position === targetCell.position
                            ) {
                                return {
                                    ...c,
                                    id: newCellId,
                                    completed: true,
                                    completion_source: "joker" as const,
                                };
                            }
                            return c;
                        }),
                    };
                }),
            );
            queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY });
        },
    });
}
