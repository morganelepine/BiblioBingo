import {
    QueryClient,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { showBadgeToasts } from "../../lib/appToast";
import { isBingoComplete } from "../../lib/bingo";
import { showCelebration } from "../../lib/celebration";
import { getDaysSince } from "../../lib/date";
import { api } from "../../lib/api";
import { reportError } from "../../lib/reportError";
import { seededShuffle, uuidToSeed } from "../../lib/shuffle";
import { supabase } from "../../lib/supabase";
import { showReviewPrompt } from "../../lib/reviewPrompt";
import { useShouldShowReviewPrompt } from "../profile/useReviewPrompt";
import { BADGES_QUERY_KEY } from "../profile/useBadges";
import { useProfileQuery } from "../profile/useProfile";
import { useAuth } from "../useAuth";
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

// Fixed per grid, so a cell keeps its place between renders and devices.
function shuffleCells(bingo: Bingo): Bingo {
    return { ...bingo, cells: seededShuffle(bingo.cells, uuidToSeed(bingo.id)) };
}

/** Cells come back merged with their template theme, one per position. */
export function useBingosQuery() {
    const { user } = useAuth();
    return useQuery({
        queryKey: BINGO_QUERY_KEY,
        enabled: !!user,
        queryFn: async () =>
            (await api<Bingo[]>("GET", "/bingos")).map(shuffleCells),
    });
}

/**
 * The user's single active "constant" grid, looked up by profiles.main_user_bingo_id.
 */
export function useMainBingo() {
    const bingosQuery = useBingosQuery();
    const { data: profile } = useProfileQuery();

    const mainBingo = bingosQuery.data?.find(
        (b) => b.id === profile?.main_user_bingo_id,
    );

    return { ...bingosQuery, mainBingo };
}

/** Without book_note: private to its owner. */
export function useFriendBingosQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["bingos", "friend", friendId],
        enabled: !!friendId,
        queryFn: async () =>
            (await api<Bingo[]>("GET", `/friends/${friendId}/bingos`)).map(
                shuffleCells,
            ),
    });
}

type CellRef = Pick<BingoCell, "user_bingo_id" | "position">;

const cellPath = (cell: CellRef) =>
    `/bingos/${cell.user_bingo_id}/cells/${cell.position}`;

type UpdateCellInput = {
    cell: CellRef;
    book_title: string;
    book_author?: string | null;
    book_rating?: number | null;
    book_note?: string | null;
    cover_url?: string | null;
    read_at?: string | null;
};

/** Logs a book on an empty cell. The server takes the theme from the template
 * and consumes any idea pinned there; 409 if the grid expired or the cell is taken. */
export function useUpdateCell() {
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: ({ cell, ...book }: UpdateCellInput) =>
            api<SavedCellRow>("PUT", cellPath(cell), book),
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
                const theme = bingo?.cells.find(
                    (c) => c.position === cell.position,
                )?.theme;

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
                    theme_label: theme?.label,
                    theme_category: theme?.category,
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
                    const badges = await api<Badge[]>(
                        "POST",
                        `/cells/${data.id}/evaluate-badges`,
                    );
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
    cell: CellRef;
    suggested_book_title: string;
    suggested_book_author?: string | null;
    suggested_cover_url?: string | null;
};

/** Pins a reading idea onto an empty cell as a suggestion, without completing it
 * The cell stays open until the book is actually read. */
export function useSuggestCell() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ cell, ...suggestion }: SuggestCellInput) =>
            api<SavedCellRow>("PUT", `${cellPath(cell)}/suggestion`, suggestion),
        onSuccess: (data, { cell }) => {
            updateCachedCell(queryClient, cell, (c) => ({
                ...c,
                id: data.id,
                completed: data.completed,
                suggested_book_title: data.suggested_book_title ?? undefined,
                suggested_book_author: data.suggested_book_author ?? undefined,
                suggested_cover_url: data.suggested_cover_url ?? undefined,
                updated_at: data.updated_at ?? undefined,
            }));
        },
    });
}

// What a cell looks like once its row is gone: only its template theme is left.
function emptiedCell(cell: BingoCell): BingoCell {
    return {
        id: null,
        user_bingo_id: cell.user_bingo_id,
        position: cell.position,
        theme_id: cell.theme_id,
        theme: cell.theme,
        completed: false,
    };
}

function updateCachedCell(
    queryClient: QueryClient,
    target: CellRef,
    update: (cell: BingoCell) => BingoCell,
) {
    return queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
        current?.map((bingo) =>
            bingo.id === target.user_bingo_id
                ? {
                      ...bingo,
                      cells: bingo.cells.map((c) =>
                          c.position === target.position ? update(c) : c,
                      ),
                  }
                : bingo,
        ),
    );
}

function forgetGridBook(queryClient: QueryClient, cellId: string | null) {
    queryClient.setQueryData<BookEntry[]>(BOOKS_QUERY_KEY, (current) =>
        current?.filter((entry) => entry.user_bingo_cell_id !== cellId),
    );
}

/** Unchecks a cell. Its book goes back to the library, in the same request. */
export function useDeleteCell() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ cell }: { cell: BingoCell }) =>
            api<{ user_book: UserBook | null }>("DELETE", cellPath(cell)),
        onSuccess: ({ user_book }, { cell }) => {
            updateCachedCell(queryClient, cell, emptiedCell);
            forgetGridBook(queryClient, cell.id);
            if (user_book) {
                queryClient.setQueryData<UserBook[]>(
                    USER_BOOKS_QUERY_KEY,
                    (current) => current && [user_book, ...current],
                );
            }
        },
    });
}

/** Moves a logged book to another cell in one request (a joker moves with
 * useMoveJokerCard). A refused target leaves the source cell untouched. */
export function useMoveBook() {
    const queryClient = useQueryClient();
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: ({ source, target }: { source: BingoCell; target: CellRef }) =>
            api<SavedCellRow>("POST", `/cells/${source.id}/move`, {
                user_bingo_id: target.user_bingo_id,
                position: target.position,
            }),
        onSuccess: (data, { source, target }) => {
            updateCachedCell(queryClient, source, emptiedCell);
            forgetGridBook(queryClient, source.id);
            onCellSaved(data, target);
        },
    });
}

/**
 * Unpins an idea from a cell, e.g. when it gets re-applied elsewhere
 * (see ApplyUserBookModal). The idea itself stays in the library.
 */
export function useClearCellSuggestion() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id }: { id: string }) =>
            api<void>("DELETE", `/cells/${id}/suggestion`),
        onSuccess: (_data, { id }) => {
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.map((bingo) => ({
                    ...bingo,
                    cells: bingo.cells.map((c) => {
                        if (c.id !== id) return c;
                        // The server drops the row when nothing else was on it.
                        if (!c.completed) return emptiedCell(c);
                        return {
                            ...c,
                            suggested_book_title: undefined,
                            suggested_book_author: undefined,
                            suggested_cover_url: undefined,
                        };
                    }),
                })),
            );
        },
    });
}

const THEMATIC_TEMPLATES_QUERY_KEY = ["thematic_templates"] as const;

export function useThematicTemplates() {
    return useQuery({
        queryKey: THEMATIC_TEMPLATES_QUERY_KEY,
        queryFn: () =>
            api<ThematicTemplate[]>("GET", "/templates?kind=thematic"),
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
        mutationFn: ({
            userBook,
            cell,
        }: {
            userBook: Pick<UserBook, "id">;
            cell: CellRef;
        }) =>
            api<SavedCellRow>("POST", "/cards/flashback/play", {
                user_book_id: userBook.id,
                user_bingo_id: cell.user_bingo_id,
                position: cell.position,
            }),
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
