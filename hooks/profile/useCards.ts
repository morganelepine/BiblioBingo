import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppAlert } from "../../lib/appAlert";
import { pick } from "../../lib/pick";
import { reportError } from "../../lib/reportError";
import { supabase } from "../../lib/supabase";
import { BINGO_QUERY_KEY } from "../bingos/useBingos";
import { Bingo, BingoCell, CardStatus, CardType, UserCard } from "../../types";

export const CARDS_QUERY_KEY = ["cards"] as const;

const USER_CARDS_SELECT =
    "id, status, used_at, used_on_user_bingo_cell_id, card_types(id, code, label, description, icon)";

type RawCardType = CardType | CardType[] | null;

type RawUserCardRow = {
    id: string;
    status: CardStatus;
    used_at?: string;
    used_on_user_bingo_cell_id?: string;
    card_types: RawCardType;
};

function mapUserCardRow(row: RawUserCardRow): UserCard | undefined {
    const card_type = pick(row.card_types);
    if (!card_type) return undefined;
    return {
        id: row.id,
        status: row.status,
        used_at: row.used_at,
        used_on_user_bingo_cell_id: row.used_on_user_bingo_cell_id,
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
                .from("card_types")
                .select("id, code, label, description, icon")
                .order("created_at", { ascending: true });

            if (error) throw error;

            return data as CardType[];
        },
    });
}

/** How many Jokers the current user still has available, for the UI badge. */
export function useAvailableJokerCount(): number {
    const { data: cards } = useCardsQuery();
    return (cards ?? []).filter(
        (c) => c.status === "available" && c.card_type.code === "joker",
    ).length;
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
                : "C'est ton dernier joker."
        }`;

        AppAlert.alert("Utiliser un Joker ?", message, [
            {
                text: "Utiliser",
                onPress: async () => {
                    try {
                        await useJokerCard.mutateAsync({ cell });
                        onSuccess();
                    } catch (error) {
                        reportError("Error using joker card:", error);
                        AppAlert.alert(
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
