import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import {
    BINGO_QUERY_KEY,
    BOOKS_QUERY_KEY,
    USER_BOOKS_QUERY_KEY,
} from "../../query/keys";
import { Theme } from "../../types";

// The catalogue only changes from the backoffice.
const THEMES_STALE_TIME_MS = 60 * 60 * 1000;

/** The themes a custom grid can be made of, by category then label. */
export function usePickableThemes() {
    return useQuery({
        queryKey: ["themes"],
        staleTime: THEMES_STALE_TIME_MS,
        queryFn: () => api<Theme[]>("GET", "/themes"),
    });
}

type NewGrid = {
    title: string;
    /** One per cell, in order: their number is the grid's size. */
    theme_ids: string[];
    /** YYYY-MM-DD, null for a grid without an end date. */
    valid_until: string | null;
};

/** 409 when too many custom grids are ongoing. */
export function useCreateCustomBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (grid: NewGrid) =>
            api<{ id: string }>("POST", "/bingos/custom", grid),
        // Awaited: the new grid's page looks it up in the list.
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY }),
    });
}

type GridChanges = {
    bingoId: string;
    title?: string;
    themes?: { position: number; theme_id: string }[];
};

/** Renames a custom grid and changes the themes of its empty cells.
 * The server unpins the ideas those cells held. */
export function useUpdateCustomBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ bingoId, ...changes }: GridChanges) =>
            api<void>("PATCH", `/bingos/custom/${bingoId}`, changes),
        onSuccess: () => {
            // The grid's title is shown along its books.
            void queryClient.invalidateQueries({ queryKey: BOOKS_QUERY_KEY });
            void queryClient.invalidateQueries({
                queryKey: USER_BOOKS_QUERY_KEY,
            });
            return queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY });
        },
    });
}

/** Closes an ongoing custom grid, or opens it again: 409 when too many custom
 * grids are ongoing, 410 when its own end date has passed. */
export function useArchiveCustomBingo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            bingoId,
            archived,
        }: {
            bingoId: string;
            archived: boolean;
        }) =>
            api<void>(
                archived ? "PUT" : "DELETE",
                `/bingos/custom/${bingoId}/archive`,
            ),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: BINGO_QUERY_KEY }),
    });
}
