import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showBadgeToasts } from "../../lib/appToast";
import { isBingoComplete } from "../../lib/bingo";
import { showCelebration } from "../../lib/celebration";
import { getDaysSince } from "../../lib/date";
import { pick } from "../../lib/pick";
import { reportError } from "../../lib/reportError";
import { seededShuffle, uuidToSeed } from "../../lib/shuffle";
import { supabase } from "../../lib/supabase";
import { showReviewPrompt } from "../../lib/reviewPrompt";
import { useShouldShowReviewPrompt } from "../profile/useReviewPrompt";
import { BADGES_QUERY_KEY } from "../profile/useBadges";
import { useProfileQuery } from "../profile/useProfile";
import { BOOKS_QUERY_KEY } from "../books/useBooks";
import { USER_BOOKS_QUERY_KEY } from "../books/useUserBooks";
import {
    Badge,
    Bingo,
    BingoCell,
    BookEntry,
    CellCompletionSource,
    GridSize,
    ThematicTemplate,
    UserBook,
} from "../../types";

export const BINGO_QUERY_KEY = ["bingos"] as const;

// Gives LogCellModal's closing animation time to finish before the review
// prompt fades in over it, rather than the two visually colliding.
const REVIEW_PROMPT_DELAY_MS = 600;

type RawTemplate =
    | {
          kind: "constant" | "thematic";
          valid_from?: string | null;
          valid_until?: string | null;
          bingo_template_cells: RawTemplateCell[];
      }
    | {
          kind: "constant" | "thematic";
          valid_from?: string | null;
          valid_until?: string | null;
          bingo_template_cells: RawTemplateCell[];
      }[]
    | null;

type RawTemplateCell = {
    position: number;
    theme_id: string;
    themes?: any;
};

type RawUserCell = {
    id: string;
    user_bingo_id: string;
    position: number;
    theme_id: string;
    completed: boolean;
    completion_source?: "joker";
    book_title?: string;
    book_author?: string;
    book_rating?: number;
    book_note?: string;
    cover_url?: string;
    read_at?: string;
    suggested_book_title?: string;
    suggested_book_author?: string;
    suggested_cover_url?: string;
    updated_at?: string;
    themes?: any;
};

type RawUserBingoRow = {
    id: string;
    user_id: string;
    template_id?: string;
    title: string;
    grid_size: 3 | 6 | 9 | 12 | 24 | 36 | 48 | 60;
    extended_until?: string | null;
    created_at: string;
    updated_at?: string;
    user_bingo_cells: RawUserCell[];
    bingo_templates: RawTemplate;
};

const USER_BINGOS_SELECT =
    "id, user_id, template_id, title, grid_size, extended_until, created_at, updated_at";
const USER_BINGO_CELL_FIELDS =
    "id, user_bingo_id, position, theme_id, completed, completion_source, book_title, book_author, book_rating, cover_url, read_at, suggested_book_title, suggested_book_author, suggested_cover_url, updated_at";

// book_note is a private field, included only for the current user's own grids.
const USER_BINGOS_SELECT_OWN =
    `${USER_BINGOS_SELECT}, user_bingo_cells(${USER_BINGO_CELL_FIELDS}, book_note, themes(*)), bingo_templates(kind, valid_from, valid_until, bingo_template_cells(position, theme_id, themes(*)))` as const;
const USER_BINGOS_SELECT_FRIEND =
    `${USER_BINGOS_SELECT}, user_bingo_cells(${USER_BINGO_CELL_FIELDS}, themes(*)), bingo_templates(kind, valid_from, valid_until, bingo_template_cells(position, theme_id, themes(*)))` as const;

function mapUserBingoRow(row: RawUserBingoRow): Bingo {
    const template = pick(row.bingo_templates);
    const templateCells =
        template?.bingo_template_cells ?? ([] as RawTemplateCell[]);
    const completedCells = new Map(
        row.user_bingo_cells.map((cell) => [cell.position, cell]),
    );
    const kind: Bingo["kind"] =
        template?.kind === "thematic" ? "thematic" : "constant";

    return {
        id: row.id,
        user_id: row.user_id,
        template_id: row.template_id ?? "",
        title: row.title,
        grid_size: row.grid_size,
        kind,
        valid_from: template?.valid_from ?? undefined,
        valid_until: row.extended_until ?? template?.valid_until ?? undefined,
        extended_until: row.extended_until ?? undefined,
        created_at: row.created_at,
        updated_at: row.updated_at,
        cells: seededShuffle(
            [...templateCells]
                .sort((a, b) => a.position - b.position)
                .map((cell): BingoCell => {
                    const userCell = completedCells.get(cell.position);

                    return {
                        id: userCell?.id ?? `${row.id}-${cell.position}`,
                        user_bingo_id: row.id,
                        position: cell.position,
                        theme_id: cell.theme_id,
                        themes: pick(cell.themes),
                        completed: userCell?.completed ?? false,
                        completion_source: userCell?.completion_source,
                        book_title: userCell?.book_title,
                        book_author: userCell?.book_author,
                        book_rating: userCell?.book_rating,
                        book_note: userCell?.book_note,
                        cover_url: userCell?.cover_url,
                        read_at: userCell?.read_at,
                        suggested_book_title: userCell?.suggested_book_title,
                        suggested_book_author: userCell?.suggested_book_author,
                        suggested_cover_url: userCell?.suggested_cover_url,
                        updated_at: userCell?.updated_at,
                    };
                }),
            uuidToSeed(row.id),
        ),
    };
}

export function useBingosQuery() {
    return useQuery({
        queryKey: BINGO_QUERY_KEY,
        queryFn: async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return [];

            const { data, error } = await supabase
                .from("user_bingos")
                .select(USER_BINGOS_SELECT_OWN)
                .eq("user_id", user.id)
                .eq("is_archived", false)
                .order("created_at", { ascending: true });

            if (error) throw error;

            return (data as RawUserBingoRow[]).map(mapUserBingoRow);
        },
    });
}

/**
 * The user's single active "constant" grid
 * (DB-enforced: at most one is_main + non-archived bingo per user at a time).
 * Looked up by profiles.main_user_bingo_id
 */
export function useMainBingo() {
    const bingosQuery = useBingosQuery();
    const { data: profile } = useProfileQuery();

    const mainBingo = bingosQuery.data?.find(
        (b) => b.id === profile?.main_user_bingo_id,
    );

    return { ...bingosQuery, mainBingo };
}

export function useFriendBingosQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["bingos", "friend", friendId],
        enabled: !!friendId,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("user_bingos")
                .select(USER_BINGOS_SELECT_FRIEND)
                .eq("user_id", friendId as string)
                .eq("is_archived", false)
                .order("created_at", { ascending: true });

            if (error) throw error;

            return (data as RawUserBingoRow[]).map(mapUserBingoRow);
        },
    });
}

type UpdateCellInput = {
    cell: Pick<BingoCell, "id" | "user_bingo_id" | "position" | "theme_id">;
    completed: boolean;
    completion_source?: CellCompletionSource | null;
    book_title?: string | null;
    book_author?: string | null;
    book_rating?: number | null;
    book_note?: string | null;
    cover_url?: string | null;
    read_at?: string | null;
};

const UPDATE_CELL_SELECT = `${USER_BINGO_CELL_FIELDS}, book_note`;

export function useUpdateCell() {
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: async ({ cell, ...rest }: UpdateCellInput) => {
            // Completing a cell consumes any pending idea suggestion
            // It no longer needs to be shown once a real book is logged there
            const payload = rest.completed
                ? {
                      ...rest,
                      suggested_book_title: null,
                      suggested_book_author: null,
                      suggested_cover_url: null,
                  }
                : rest;
            const { data: existingCell, error: existingCellError } =
                await supabase
                    .from("user_bingo_cells")
                    .select(UPDATE_CELL_SELECT)
                    .eq("user_bingo_id", cell.user_bingo_id)
                    .eq("position", cell.position)
                    .maybeSingle();

            if (existingCellError) {
                throw existingCellError;
            }

            if (existingCell) {
                const { data, error } = await supabase
                    .from("user_bingo_cells")
                    .update(payload)
                    .eq("id", existingCell.id)
                    .select(UPDATE_CELL_SELECT)
                    .single();

                if (error) throw error;

                if (payload.completed) {
                    // The case is now officially checked — any idea that
                    // had been pinned to it as a suggestion is consumed.
                    await supabase
                        .from("user_books")
                        .delete()
                        .eq("linked_cell_id", data.id);
                }

                return data;
            }

            const { data, error } = await supabase
                .from("user_bingo_cells")
                .insert({
                    user_bingo_id: cell.user_bingo_id,
                    position: cell.position,
                    theme_id: cell.theme_id,
                    ...payload,
                })
                .select(UPDATE_CELL_SELECT)
                .single();

            if (error) throw error;

            return data;
        },
        onSuccess: (data, { cell }) => onCellSaved(data, cell),
    });
}

type SavedCellRow = {
    id: string;
    user_bingo_id: string;
    completed: boolean;
    completion_source?: CellCompletionSource | null;
    book_title?: string | null;
    book_author?: string | null;
    book_rating?: number | null;
    book_note?: string | null;
    cover_url?: string | null;
    read_at?: string | null;
    suggested_book_title?: string | null;
    suggested_book_author?: string | null;
    suggested_cover_url?: string | null;
    updated_at?: string | null;
};

/** Cache updates and follow-ups (review prompt, badges, celebration) once a
 * cell row has been saved — shared by useUpdateCell and usePlayFlashbackCard. */
function useOnCellSaved() {
    const queryClient = useQueryClient();
    const shouldShowReviewPrompt = useShouldShowReviewPrompt();

    return (
        data: SavedCellRow,
        cell: Pick<BingoCell, "user_bingo_id" | "position">,
    ) => {
        let justCompletedBingo: Bingo | undefined;

        if (data.completed) {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) =>
                    current?.filter(
                        (book) => book.linked_cell_id !== data.id,
                    ),
            );
        }

        const updatedBingos = queryClient.setQueryData<Bingo[]>(
            BINGO_QUERY_KEY,
            (current) =>
                current?.map((bingo) => {
                    if (bingo.id !== cell.user_bingo_id) return bingo;
                    const wasComplete = isBingoComplete(bingo);
                    const updated: Bingo = {
                        ...bingo,
                        cells: bingo.cells.map((c) =>
                            c.position === cell.position
                                ? {
                                      ...c,
                                      id: data.id,
                                      completed: data.completed,
                                      completion_source:
                                          data.completion_source ??
                                          undefined,
                                      book_title:
                                          data.book_title ?? undefined,
                                      book_author:
                                          data.book_author ?? undefined,
                                      book_rating:
                                          data.book_rating ?? undefined,
                                      book_note:
                                          data.book_note ?? undefined,
                                      cover_url:
                                          data.cover_url ?? undefined,
                                      read_at: data.read_at ?? undefined,
                                      suggested_book_title:
                                          data.suggested_book_title ??
                                          undefined,
                                      suggested_book_author:
                                          data.suggested_book_author ??
                                          undefined,
                                      suggested_cover_url:
                                          data.suggested_cover_url ??
                                          undefined,
                                      updated_at:
                                          data.updated_at ?? undefined,
                                  }
                                : c,
                        ),
                    };
                    if (!wasComplete && isBingoComplete(updated)) {
                        justCompletedBingo = updated;
                    }
                    return updated;
                }),
        );

        queryClient.setQueryData<BookEntry[]>(
            BOOKS_QUERY_KEY,
            (current) => {
                if (!current) return current;
                const withoutEntry = current.filter(
                    (entry) => entry.user_bingo_cell_id !== data.id,
                );
                if (!data.completed || !data.book_title) {
                    return withoutEntry;
                }

                const bingo = queryClient
                    .getQueryData<Bingo[]>(BINGO_QUERY_KEY)
                    ?.find((b) => b.id === cell.user_bingo_id);
                const themes = bingo?.cells.find(
                    (c) => c.position === cell.position,
                )?.themes;

                const entry: BookEntry = {
                    user_bingo_cell_id: data.id,
                    user_bingo_id: data.user_bingo_id,
                    user_bingo_title: bingo?.title ?? "",
                    book_title: data.book_title,
                    book_author: data.book_author ?? undefined,
                    book_rating: data.book_rating ?? undefined,
                    book_note: data.book_note ?? undefined,
                    cover_url: data.cover_url ?? undefined,
                    read_at: data.read_at ?? undefined,
                    theme_label: themes?.label,
                    theme_category: themes?.category,
                };

                return [entry, ...withoutEntry].sort((a, b) =>
                    (b.read_at ?? "").localeCompare(a.read_at ?? ""),
                );
            },
        );

        // The 2nd logged book (across all grids) is the earliest reliable
        // "this person is actually using the app" signal.
        if (shouldShowReviewPrompt) {
            const totalLoggedBooks = (updatedBingos ?? []).reduce(
                (count, bingo) =>
                    count +
                    bingo.cells.filter((c) => c.completed && c.book_title)
                        .length,
                0,
            );
            if (totalLoggedBooks >= 2) {
                setTimeout(showReviewPrompt, REVIEW_PROMPT_DELAY_MS);
            }
        }

        if (data.completed) {
            // Fire-and-forget: don't make the user wait on this extra
            // round-trip, the cell update itself already succeeded.
            // Resolves after LogCellModal has already closed in
            // practice, which is what surfaces the toast on the
            // grid screen rather than over the closing modal.
            void (async () => {
                try {
                    const { data: newBadges, error } =
                        await supabase.functions.invoke(
                            "evaluate-cell-badges",
                            { body: { cellId: data.id } },
                        );
                    if (error) throw error;
                    const badges = (newBadges ?? []) as Badge[];
                    if (badges.length) {
                        queryClient.invalidateQueries({
                            queryKey: BADGES_QUERY_KEY,
                        });
                    }
                    // evaluateCellBadges also silently grants Joker/Reco milestones as a side effect
                    // (see awardJokerMilestones/awardRecoMilestones)
                    // without reporting them back here, so unlike badges above
                    // there's no `if` guard to skip an empty grant
                    queryClient.invalidateQueries({
                        queryKey: ["cards"],
                    });

                    if (justCompletedBingo) {
                        showCelebration({
                            bingoTitle: justCompletedBingo.title,
                            days: getDaysSince(
                                justCompletedBingo.created_at,
                            ),
                            badges,
                        });
                    } else if (badges.length) {
                        showBadgeToasts(badges);
                    }
                } catch (error) {
                    reportError("Error evaluating cell badges:", error);
                }
            })();
        }
    };
}

type SuggestCellInput = {
    cell: Pick<BingoCell, "id" | "user_bingo_id" | "position" | "theme_id">;
    suggested_book_title: string;
    suggested_book_author?: string | null;
    suggested_cover_url?: string | null;
};

const SUGGEST_CELL_SELECT =
    "id, user_bingo_id, position, theme_id, completed, suggested_book_title, suggested_book_author, suggested_cover_url, updated_at";

/** Pins a reading idea onto an empty cell as a suggestion, without completing it
 * The cell stays open until the book is actually read. */
export function useSuggestCell() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ cell, ...payload }: SuggestCellInput) => {
            const { data: existingCell, error: existingCellError } =
                await supabase
                    .from("user_bingo_cells")
                    .select(SUGGEST_CELL_SELECT)
                    .eq("user_bingo_id", cell.user_bingo_id)
                    .eq("position", cell.position)
                    .maybeSingle();

            if (existingCellError) {
                throw existingCellError;
            }

            if (existingCell) {
                const { data, error } = await supabase
                    .from("user_bingo_cells")
                    .update(payload)
                    .eq("id", existingCell.id)
                    .select(SUGGEST_CELL_SELECT)
                    .single();

                if (error) throw error;

                return data;
            }

            const { data, error } = await supabase
                .from("user_bingo_cells")
                .insert({
                    user_bingo_id: cell.user_bingo_id,
                    position: cell.position,
                    theme_id: cell.theme_id,
                    ...payload,
                })
                .select(SUGGEST_CELL_SELECT)
                .single();

            if (error) throw error;

            return data;
        },
        onSuccess: (data, { cell }) => {
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.map((bingo) => {
                    if (bingo.id !== cell.user_bingo_id) return bingo;
                    return {
                        ...bingo,
                        cells: bingo.cells.map((c) =>
                            c.position === cell.position
                                ? {
                                      ...c,
                                      id: data.id,
                                      completed: data.completed,
                                      suggested_book_title:
                                          data.suggested_book_title ??
                                          undefined,
                                      suggested_book_author:
                                          data.suggested_book_author ??
                                          undefined,
                                      suggested_cover_url:
                                          data.suggested_cover_url ?? undefined,
                                      updated_at: data.updated_at ?? undefined,
                                  }
                                : c,
                        ),
                    };
                }),
            );
        },
    });
}

type DeleteCellInput = {
    cell: Pick<BingoCell, "id" | "user_bingo_id" | "position">;
};

export function useDeleteCell() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ cell }: DeleteCellInput) => {
            const { error } = await supabase
                .from("user_bingo_cells")
                .delete()
                .eq("user_bingo_id", cell.user_bingo_id)
                .eq("position", cell.position);

            if (error) throw error;
        },
        onSuccess: (_data, { cell }) => {
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.map((bingo) => {
                    if (bingo.id !== cell.user_bingo_id) return bingo;
                    return {
                        ...bingo,
                        cells: bingo.cells.map((c) =>
                            c.position === cell.position
                                ? {
                                      ...c,
                                      id: `${bingo.id}-${cell.position}`,
                                      completed: false,
                                      completion_source: undefined,
                                      book_title: undefined,
                                      book_author: undefined,
                                      book_rating: undefined,
                                      book_note: undefined,
                                      cover_url: undefined,
                                      read_at: undefined,
                                      suggested_book_title: undefined,
                                      suggested_book_author: undefined,
                                      suggested_cover_url: undefined,
                                      updated_at: undefined,
                                  }
                                : c,
                        ),
                    };
                }),
            );

            queryClient.setQueryData<BookEntry[]>(BOOKS_QUERY_KEY, (current) =>
                current?.filter(
                    (entry) => entry.user_bingo_cell_id !== cell.id,
                ),
            );
        },
    });
}

/**
 * Deletes a pending-suggestion row by id — used when an idea gets re-applied
 * to a different cell (see ApplyUserBookModal), so the cell it used to be
 * pinned to doesn't keep showing it forever. Unlike useDeleteCell this only
 * ever targets suggestion-only rows (never a completed one: completing a
 * cell already deletes the linked user_books row, see useUpdateCell), so
 * matching on id alone is safe.
 */
export function useClearCellSuggestion() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id }: { id: string }) => {
            const { error } = await supabase
                .from("user_bingo_cells")
                .delete()
                .eq("id", id);

            if (error) throw error;
        },
        onSuccess: (_data, { id }) => {
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.map((bingo) => ({
                    ...bingo,
                    cells: bingo.cells.map((c) =>
                        c.id === id
                            ? {
                                  ...c,
                                  id: `${bingo.id}-${c.position}`,
                                  suggested_book_title: undefined,
                                  suggested_book_author: undefined,
                                  suggested_cover_url: undefined,
                                  updated_at: undefined,
                              }
                            : c,
                    ),
                })),
            );
        },
    });
}

const THEMATIC_TEMPLATES_QUERY_KEY = ["thematic_templates"] as const;

export function useThematicTemplates() {
    return useQuery({
        queryKey: THEMATIC_TEMPLATES_QUERY_KEY,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("bingo_templates")
                .select("id, title, grid_size, valid_from, valid_until")
                .eq("kind", "thematic")
                .is("archived_at", null)
                .order("valid_from", { ascending: true });

            if (error) throw error;

            return (data ?? []).map(
                (row): ThematicTemplate => ({
                    id: String(row.id),
                    title: String(row.title),
                    grid_size: row.grid_size as GridSize,
                    valid_from: String(row.valid_from),
                    valid_until: String(row.valid_until),
                }),
            );
        },
    });
}

export function useUpgradeMainBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            bingoId,
            newSize,
            currentSize,
        }: {
            bingoId: string;
            newSize: GridSize;
            currentSize?: GridSize;
        }) => {
            const { data: template, error: templateError } = await supabase
                .from("bingo_templates")
                .select("id, title")
                .eq("kind", "constant")
                .eq("grid_size", newSize)
                .is("archived_at", null)
                .single();

            if (templateError) throw templateError;

            const { error } = await supabase
                .from("user_bingos")
                .update({
                    template_id: template.id,
                    grid_size: newSize,
                    title: String(template.title),
                })
                .eq("id", bingoId);

            if (error) throw error;

            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (user) {
                await supabase
                    .from("profiles")
                    .update({ main_grid_size: newSize })
                    .eq("id", user.id);
            }

            if (currentSize && newSize < currentSize) {
                // Shrinking the grid drops every cell beyond the new size —
                // preserve any completed book on them as an unfiled "read" entry
                // (see handleDeleteCell) instead of losing it.
                if (user) {
                    const { data: droppedCells, error: droppedError } =
                        await supabase
                            .from("user_bingo_cells")
                            .select(
                                "book_title, book_author, book_rating, book_note, cover_url, read_at",
                            )
                            .eq("user_bingo_id", bingoId)
                            .eq("completed", true)
                            .not("book_title", "is", null)
                            .gte("position", newSize);

                    if (droppedError) throw droppedError;

                    if (droppedCells?.length) {
                        const { error: insertError } = await supabase
                            .from("user_books")
                            .insert(
                                droppedCells.map((cell) => ({
                                    user_id: user.id,
                                    status: "read" as const,
                                    book_title: cell.book_title as string,
                                    book_author: cell.book_author,
                                    book_rating: cell.book_rating,
                                    book_note: cell.book_note,
                                    cover_url: cell.cover_url,
                                    read_at: cell.read_at,
                                })),
                            );

                        if (insertError) throw insertError;
                    }
                }

                const { error: deleteError } = await supabase
                    .from("user_bingo_cells")
                    .delete()
                    .eq("user_bingo_id", bingoId)
                    .gte("position", newSize);

                if (deleteError) throw deleteError;
            }

            // Tops up cards for the new size tier:
            // 1 Joker at 24+, 1 Joker & 1 Reco at 48+.
            // See _shared/grantMainGridTierCards.ts.
            const { error: grantError } = await supabase.functions.invoke(
                "grant-main-grid-tier-cards",
            );
            if (grantError) throw grantError;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: ["profile"] });
            queryClient.invalidateQueries({ queryKey: USER_BOOKS_QUERY_KEY });
            // Literal ["cards"] rather than importing CARDS_QUERY_KEY from useCards.ts,
            // which already imports BINGO_QUERY_KEY from here.
            // Importing back would create a circular dependency.
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
    });
}

export function useRemoveBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ bingoId }: { bingoId: string }) => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            // Move the completed cells to user_books before deleting the bingo,
            // so the user doesn't lose any logged books.
            const { data: cellsWithBooks, error: cellsError } = await supabase
                .from("user_bingo_cells")
                .select(
                    "book_title, book_author, book_rating, book_note, cover_url, read_at",
                )
                .eq("user_bingo_id", bingoId)
                .eq("completed", true)
                .not("book_title", "is", null);

            if (cellsError) throw cellsError;

            if (cellsWithBooks && cellsWithBooks.length > 0) {
                const { error: insertError } = await supabase
                    .from("user_books")
                    .insert(
                        cellsWithBooks.map((cell) => ({
                            user_id: user.id,
                            status: "read" as const,
                            book_title: cell.book_title as string,
                            book_author: cell.book_author,
                            book_rating: cell.book_rating,
                            book_note: cell.book_note,
                            cover_url: cell.cover_url,
                            read_at: cell.read_at,
                        })),
                    );

                if (insertError) throw insertError;
            }

            const { error } = await supabase
                .from("user_bingos")
                .delete()
                .eq("id", bingoId);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: USER_BOOKS_QUERY_KEY });
        },
    });
}

/**
 * Adds a thematic grid, either the normal way (a currently-valid template)
 * or via the avant-première "grid" card (useGridCard: true, for a not-yet-valid one).
 * Both go through the add-thematic-bingo Edge Function rather than a direct insert.
 */
export function useAddThematicBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            templateId,
            useGridCard = false,
        }: {
            templateId: string;
            useGridCard?: boolean;
        }) => {
            const { data, error } = await supabase.functions.invoke(
                "add-thematic-bingo",
                { body: { templateId, useGridCard } },
            );
            if (error) throw error;
            return data as { id: string };
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
            // See the comment on the same call in useUpgradeMainBingo above.
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
    });
}

/** Spends a "late" (retardataire) card to reopen an expired thematic grid for one month. */
export function useExtendExpiredBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ userBingoId }: { userBingoId: string }) => {
            const { data, error } = await supabase.functions.invoke(
                "extend-expired-bingo",
                { body: { userBingoId } },
            );
            if (error) throw error;
            return data as { extendedUntil: string };
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
            // See the comment on the same call in useUpgradeMainBingo above.
            queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
    });
}

/** Spends a "flashback" card to place a read book onto a case of a grid whose dates don't cover its read_at. */
export function usePlayFlashbackCard() {
    const queryClient = useQueryClient();
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: async ({
            userBook,
            cell,
        }: {
            userBook: Pick<UserBook, "id">;
            cell: Pick<BingoCell, "user_bingo_id" | "position">;
        }) => {
            const { data, error } = await supabase.functions.invoke(
                "play-flashback-card",
                {
                    body: {
                        userBookId: userBook.id,
                        userBingoId: cell.user_bingo_id,
                        position: cell.position,
                    },
                },
            );
            if (error) throw error;

            const { data: savedCell, error: savedCellError } = await supabase
                .from("user_bingo_cells")
                .select(UPDATE_CELL_SELECT)
                .eq("id", (data as { cellId: string }).cellId)
                .single();
            if (savedCellError) throw savedCellError;
            return savedCell as SavedCellRow;
        },
        onSuccess: (savedCell, { userBook, cell }) => {
            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) => current?.filter((book) => book.id !== userBook.id),
            );
            // See the comment on the same call in useUpgradeMainBingo above.
            queryClient.invalidateQueries({ queryKey: ["cards"] });
            onCellSaved(savedCell, cell);
        },
    });
}
