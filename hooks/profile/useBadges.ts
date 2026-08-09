import { useQuery } from "@tanstack/react-query";
import { pick } from "../../lib/pick";
import { supabase } from "../../lib/supabase";
import { Badge, UserBadge } from "../../types";

export const BADGES_QUERY_KEY = ["badges"] as const;

const USER_BADGES_SELECT =
    "id, earned_at, badges(id, code, label, description, icon, criteria)";

type RawBadge = Badge | Badge[] | null;

type RawUserBadgeRow = {
    id: string;
    earned_at: string;
    badges: RawBadge;
};

/** Maps a raw user badge row from the database to a UserBadge object. */
function mapUserBadgeRow(row: RawUserBadgeRow): UserBadge | undefined {
    const badge = pick(row.badges);
    if (!badge) return undefined;
    return {
        id: row.id,
        earned_at: row.earned_at,
        badge,
    };
}

/** Badges earned by the current user (private read, RLS-restricted). */
export function useBadgesQuery() {
    return useQuery({
        queryKey: BADGES_QUERY_KEY,
        queryFn: async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return [];

            const { data, error } = await supabase
                .from("user_badges")
                .select(USER_BADGES_SELECT)
                .eq("user_id", user.id)
                .order("earned_at", { ascending: false });

            if (error) throw error;

            return (data as unknown as RawUserBadgeRow[])
                .map(mapUserBadgeRow)
                .filter((b): b is UserBadge => b !== undefined);
        },
    });
}

/** Full badge catalogue (public read, RLS-unrestricted), earned or not. */
export function useAllBadgesQuery() {
    return useQuery({
        queryKey: ["badges", "catalogue"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("badges")
                .select("id, code, label, description, icon, criteria")
                .order("created_at", { ascending: true });

            if (error) throw error;

            return data as Badge[];
        },
    });
}

/** Badges earned by a friend (public read, RLS-unrestricted). */
export function useFriendBadgesQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["badges", "friend", friendId],
        enabled: !!friendId,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("user_badges")
                .select(USER_BADGES_SELECT)
                .eq("user_id", friendId as string)
                .order("earned_at", { ascending: false });

            if (error) throw error;

            return (data as unknown as RawUserBadgeRow[])
                .map(mapUserBadgeRow)
                .filter((b): b is UserBadge => b !== undefined);
        },
    });
}
