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
import { isAlphabetGrid } from "../../lib/alphabetGrid";
import { seededShuffle, uuidToSeed } from "../../lib/shuffle";
import { showReviewPrompt } from "../../lib/reviewPrompt";
import { useShouldShowReviewPrompt } from "../profile/useReviewPrompt";
import { BADGES_QUERY_KEY } from "../profile/useBadges";
import { useProfileQuery } from "../profile/useProfile";
import { useAuth } from "../useAuth";
import {
    BINGO_QUERY_KEY,
    BOOKS_QUERY_KEY,
    PROFILE_QUERY_KEY,
    USER_BOOKS_QUERY_KEY,
} from "../../query/keys";
import { PERSISTED_QUERY } from "../../query/persistence";
import { invalidateWorkReadings } from "../../query/workReadings";
import {
    Badge,
    Bingo,
    BingoCell,
    BookEntry,
    CellCompletionSource,
    GridSize,
    ThematicTemplate,
    Theme,
    UserBook,
} from "../../types";

export { BINGO_QUERY_KEY };

// Gives LogCellModal's closing animation time to finish before the review
// prompt fades in over it, rather than the two visually colliding.
const REVIEW_PROMPT_DELAY_MS = 600;

// Fixed per grid, so a cell keeps its place between renders and devices.
// The alphabet grid stays in order, from A to Z, and a custom one as it was made.
function shuffleCells(bingo: Bingo): Bingo {
    if (isAlphabetGrid(bingo) || bingo.kind === "custom") return bingo;
    return {
        ...bingo,
        cells: seededShuffle(bingo.cells, uuidToSeed(bingo.id)),
    };
}

/** Cells come back merged with their template theme, one per position. */
export function useBingosQuery() {
    const { user } = useAuth();
    return useQuery({
        ...PERSISTED_QUERY,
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

export type CellRef = Pick<BingoCell, "user_bingo_id" | "position">;

const cellPath = (cell: CellRef) =>
    `/bingos/${cell.user_bingo_id}/cells/${cell.position}`;

type UpdateCellInput = {
    cell: CellRef & Pick<BingoCell, "id" | "completed">;
    book_id?: string | null;
    book_title: string;
    book_author?: string | null;
    book_rating?: number | null;
    book_note?: string | null;
    cover_url?: string | null;
    read_at?: string | null;
};

/** Logs a book on an empty cell, or edits the one already logged there.
 * Logging: the server takes the theme from the template and consumes any idea
 * pinned there; 409 if the grid expired. */
export function useUpdateCell() {
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: ({ cell, ...book }: UpdateCellInput) =>
            cell.completed && cell.id
                ? api<SavedCellRow>("PATCH", `/cells/${cell.id}/book`, book)
                : api<SavedCellRow>("PUT", cellPath(cell), book),
        onSuccess: (data, { cell }) => onCellSaved(data, cell),
    });
}

export type SavedCellRow = {
    id: string;
    user_bingo_id: string;
    completed: boolean;
    completion_source?: CellCompletionSource | null;
    book_id?: string | null;
    book_title?: string | null;
    book_author?: string | null;
    book_rating?: number | null;
    book_note?: string | null;
    cover_url?: string | null;
    read_at?: string | null;
    suggested_book_id?: string | null;
    suggested_book_title?: string | null;
    suggested_book_author?: string | null;
    suggested_cover_url?: string | null;
    updated_at?: string | null;
};

/** Cache updates and follow-ups (review prompt, badges, celebration) once a
 * cell row has been saved — by a book, a flashback or a joker. */
export function useOnCellSaved() {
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
                    current?.filter((book) => book.linked_cell_id !== data.id),
            );
        }

        invalidateWorkReadings(queryClient, {
            shared: !!data.book_id,
            patched: BINGO_QUERY_KEY,
        });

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
                                          data.completion_source ?? undefined,
                                      book_id: data.book_id ?? undefined,
                                      book_title: data.book_title ?? undefined,
                                      book_author:
                                          data.book_author ?? undefined,
                                      book_rating:
                                          data.book_rating ?? undefined,
                                      book_note: data.book_note ?? undefined,
                                      cover_url: data.cover_url ?? undefined,
                                      read_at: data.read_at ?? undefined,
                                      suggested_book_id:
                                          data.suggested_book_id ?? undefined,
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
                    if (!wasComplete && isBingoComplete(updated)) {
                        justCompletedBingo = updated;
                    }
                    return updated;
                }),
        );

        queryClient.setQueryData<BookEntry[]>(BOOKS_QUERY_KEY, (current) => {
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
                book_id: data.book_id ?? undefined,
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
        });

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
                        void queryClient.invalidateQueries({
                            queryKey: BADGES_QUERY_KEY,
                        });
                    }
                    // evaluateCellBadges also silently grants Joker/Reco milestones as a side effect
                    // (see awardJokerMilestones/awardRecoMilestones)
                    // without reporting them back here, so unlike badges above
                    // there's no `if` guard to skip an empty grant
                    void queryClient.invalidateQueries({
                        queryKey: ["cards"],
                    });

                    if (justCompletedBingo) {
                        showCelebration({
                            bingoTitle: justCompletedBingo.title,
                            days: getDaysSince(justCompletedBingo.created_at),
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

// What a cell looks like once its row is gone: only its template theme is left.
function withoutSuggestion(cell: BingoCell): BingoCell {
    return {
        ...cell,
        suggested_book_id: undefined,
        suggested_book_title: undefined,
        suggested_book_author: undefined,
        suggested_cover_url: undefined,
    };
}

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

/** A cell whose row the server just removed (unchecked, or moved away). */
export function emptyCachedCell(queryClient: QueryClient, cell: CellRef) {
    updateCachedCell(queryClient, cell, emptiedCell);
}

/** An empty cell given another theme: the server unpinned the idea it held. */
export function swapCachedTheme(
    queryClient: QueryClient,
    cell: CellRef,
    theme: Theme,
) {
    updateCachedCell(queryClient, cell, (current) => ({
        ...emptiedCell(current),
        theme_id: theme.id,
        theme,
    }));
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
            invalidateWorkReadings(queryClient, { shared: false });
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
        mutationFn: ({
            source,
            target,
        }: {
            source: BingoCell;
            target: CellRef;
        }) =>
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
                        return withoutSuggestion(c);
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

/** Resizes the main grid in one server transaction: template of the current
 * edition, cells beyond the new size dropped (their books back in the library),
 * size-tier cards granted. */
export function useUpgradeMainBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ newSize }: { newSize: GridSize }) =>
            api<void>("PATCH", "/bingos/main", { grid_size: newSize }),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
            void queryClient.invalidateQueries({
                queryKey: USER_BOOKS_QUERY_KEY,
            });
            // Literal ["cards"] rather than importing CARDS_QUERY_KEY from useCards.ts,
            // which already imports BINGO_QUERY_KEY from here.
            // Importing back would create a circular dependency.
            void queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
    });
}

/** Removes a thematic or custom grid; its books go back to the library in the same transaction. */
export function useRemoveBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ bingoId }: { bingoId: string }) =>
            api<{ user_books: UserBook[] }>("DELETE", `/bingos/${bingoId}`),
        onSuccess: ({ user_books: returnedBooks }, { bingoId }) => {
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.filter((bingo) => bingo.id !== bingoId),
            );
            queryClient.setQueryData<BookEntry[]>(BOOKS_QUERY_KEY, (current) =>
                current?.filter((entry) => entry.user_bingo_id !== bingoId),
            );
            if (returnedBooks.length) {
                queryClient.setQueryData<UserBook[]>(
                    USER_BOOKS_QUERY_KEY,
                    (current) => current && [...returnedBooks, ...current],
                );
            }
        },
    });
}

/**
 * Adds a thematic grid, either the normal way (a currently-valid template)
 * or via the avant-première "grid" card (useGridCard: true, for a not-yet-valid one).
 */
export function useAddThematicBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            templateId,
            useGridCard = false,
        }: {
            templateId: string;
            useGridCard?: boolean;
        }) =>
            api<{ id: string }>("POST", "/bingos/thematic", {
                template_id: templateId,
                use_grid_card: useGridCard,
            }),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
            // See the comment on the same call in useUpgradeMainBingo above.
            void queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
    });
}

/** Spends a "late" (retardataire) card to reopen an expired thematic grid for one month. */
export function useExtendExpiredBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ userBingoId }: { userBingoId: string }) =>
            api<{ extended_until: string }>(
                "POST",
                `/bingos/${userBingoId}/extend`,
            ),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
            // See the comment on the same call in useUpgradeMainBingo above.
            void queryClient.invalidateQueries({ queryKey: ["cards"] });
        },
    });
}

/**
 * A read book completes the cell and leaves the library;
 * an idea is pinned as a suggestion (and unpinned from the cell it was on).
 * Lives here rather than in useUserBooks for useOnCellSaved, which that file can't import back.
 */
export function useApplyUserBook() {
    const queryClient = useQueryClient();
    const onCellSaved = useOnCellSaved();

    return useMutation({
        mutationFn: ({
            userBook,
            cell,
        }: {
            userBook: UserBook;
            cell: CellRef;
        }) =>
            api<{ cell: SavedCellRow; user_book: UserBook | null }>(
                "POST",
                `/user-books/${userBook.id}/apply`,
                { user_bingo_id: cell.user_bingo_id, position: cell.position },
            ),
        onSuccess: ({ cell: saved, user_book }, { userBook, cell }) => {
            if (!user_book) {
                queryClient.setQueryData<UserBook[]>(
                    USER_BOOKS_QUERY_KEY,
                    (current) =>
                        current?.filter((book) => book.id !== userBook.id),
                );
                onCellSaved(saved, cell);
                return;
            }
            invalidateWorkReadings(queryClient, { shared: false });

            queryClient.setQueryData<UserBook[]>(
                USER_BOOKS_QUERY_KEY,
                (current) =>
                    current?.map((book) =>
                        book.id === user_book.id ? user_book : book,
                    ),
            );
            const previousCellId = userBook.linked_cell_id;
            queryClient.setQueryData<Bingo[]>(BINGO_QUERY_KEY, (current) =>
                current?.map((bingo) => ({
                    ...bingo,
                    cells: bingo.cells.map((c) => {
                        if (
                            c.user_bingo_id === cell.user_bingo_id &&
                            c.position === cell.position
                        ) {
                            return {
                                ...c,
                                id: saved.id,
                                suggested_book_id:
                                    saved.suggested_book_id ?? undefined,
                                suggested_book_title:
                                    saved.suggested_book_title ?? undefined,
                                suggested_book_author:
                                    saved.suggested_book_author ?? undefined,
                                suggested_cover_url:
                                    saved.suggested_cover_url ?? undefined,
                            };
                        }
                        if (previousCellId && c.id === previousCellId) {
                            return c.completed
                                ? withoutSuggestion(c)
                                : emptiedCell(c);
                        }
                        return c;
                    }),
                })),
            );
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
            void queryClient.invalidateQueries({ queryKey: ["cards"] });
            onCellSaved(savedCell, cell);
        },
    });
}
