import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { PERSISTED_QUERY } from "../../query/persistence";
import { Badge, UserBadge } from "../../types";
import { useAuth } from "../useAuth";

export const BADGES_QUERY_KEY = ["badges"] as const;

/** Badges earned by the current user, most recent first. */
export function useBadgesQuery() {
    const { user } = useAuth();
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: BADGES_QUERY_KEY,
        enabled: !!user,
        queryFn: () => api<UserBadge[]>("GET", "/me/badges"),
    });
}

/** Full badge catalogue (public read, RLS-unrestricted), earned or not. */
export function useAllBadgesQuery() {
    return useQuery({
        queryKey: ["badges", "catalogue"],
        queryFn: () => api<Badge[]>("GET", "/badges"),
    });
}

/** Badges earned by a friend (accepted friendship only). */
export function useFriendBadgesQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["badges", "friend", friendId],
        enabled: !!friendId,
        queryFn: () => api<UserBadge[]>("GET", `/friends/${friendId}/badges`),
    });
}
