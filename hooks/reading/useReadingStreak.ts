import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { getLocalToday } from "../../lib/date";
import {
    READING_MONTH_QUERY_KEY,
    READING_STREAK_QUERY_KEY,
} from "../../query/keys";
import { PERSISTED_QUERY } from "../../query/persistence";
import type { ReadingMonth, ReadingStreak } from "../../types";
import { useAuth } from "../useAuth";

/** Keyed by the local date, so the streak refetches when the day changes. */
export function useReadingStreak() {
    const { user } = useAuth();
    const today = getLocalToday();
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: [...READING_STREAK_QUERY_KEY, today],
        enabled: !!user,
        queryFn: () =>
            api<ReadingStreak>("GET", `/reading-streak?today=${today}`),
    });
}

/** Pages logged each day of `month` (YYYY-MM). */
export function useReadingMonth(month: string) {
    const { user } = useAuth();
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: [...READING_MONTH_QUERY_KEY, month],
        enabled: !!user,
        queryFn: () => api<ReadingMonth>("GET", `/reading-days?month=${month}`),
    });
}

export type LateDayInput = {
    /** YYYY-MM-DD, before today. */
    day: string;
    pages: number;
    book_title?: string | null;
    cover_url?: string | null;
};

/** A forgotten day, logged afterwards (or removed):
 * its month only, never the streak. */
export function useLateDay() {
    const queryClient = useQueryClient();
    const onSuccess = (_: unknown, { day }: { day: string }) =>
        queryClient.invalidateQueries({
            queryKey: [...READING_MONTH_QUERY_KEY, day.slice(0, 7)],
        });

    const add = useMutation({
        mutationFn: ({ day, ...entry }: LateDayInput) =>
            api<void>("PUT", `/reading-days/${day}/late`, entry),
        onSuccess,
    });
    const remove = useMutation({
        mutationFn: ({ day }: { day: string }) =>
            api<void>("DELETE", `/reading-days/${day}/late`),
        onSuccess,
    });
    return { add, remove };
}

/** Checks today in as read, or undoes it; the API returns the new streak. */
export function useToggleReadToday() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (read: boolean) =>
            api<ReadingStreak>(
                read ? "PUT" : "DELETE",
                `/reading-days/${getLocalToday()}`,
            ),
        onSuccess: (streak) => {
            queryClient.setQueryData(
                [...READING_STREAK_QUERY_KEY, getLocalToday()],
                streak,
            );
            void queryClient.invalidateQueries({
                queryKey: READING_MONTH_QUERY_KEY,
            });
        },
    });
}
