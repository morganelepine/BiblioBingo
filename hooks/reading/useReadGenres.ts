import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { READ_GENRES_QUERY_KEY } from "../../query/keys";
import type { GenreCount } from "../../types";
import { useAuth } from "../useAuth";

/** The genres of the catalogue books read during `year`, most read first:
 * mine, or a friend's when `friendId` is given. */
export function useReadGenres(year: number, friendId?: string) {
    const { user } = useAuth();
    const path = friendId
        ? `/friends/${friendId}/reading-genres`
        : "/reading-genres";
    return useQuery({
        queryKey: [...READ_GENRES_QUERY_KEY, friendId ?? "me", year],
        enabled: !!user,
        queryFn: () => api<GenreCount[]>("GET", `${path}?year=${year}`),
    });
}
