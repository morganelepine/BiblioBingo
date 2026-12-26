import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { READING_SESSION_STATS_QUERY_KEY } from "../../query/keys";
import type { ReadingSessionStats } from "../../types";
import { useAuth } from "../useAuth";

/** My timed readings started during `year`; private, never a friend's. */
export function useReadingSessionStats(year: number) {
    const { user } = useAuth();
    return useQuery({
        queryKey: [...READING_SESSION_STATS_QUERY_KEY, year],
        enabled: !!user,
        queryFn: () =>
            api<ReadingSessionStats>(
                "GET",
                `/reading-sessions/stats?year=${year}`,
            ),
    });
}
