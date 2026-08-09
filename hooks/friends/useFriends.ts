import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showBadgeToasts } from "../../lib/appToast";
import { supabase } from "../../lib/supabase";
import { reportError } from "../../lib/reportError";
import { Badge, FriendshipStatus, PublicProfile } from "../../types";
import { BADGES_QUERY_KEY } from "../profile/useBadges";

const FRIENDSHIPS_QUERY_KEY = ["friendships"] as const;

type RawFriendshipRow = {
    id: string;
    requester_id: string;
    addressee_id: string;
    status: FriendshipStatus;
    created_at: string;
    requester: PublicProfile | null;
    addressee: PublicProfile | null;
};

export type FriendshipRow = {
    id: string;
    status: FriendshipStatus;
    created_at: string;
    direction: "incoming" | "outgoing";
    profile: PublicProfile;
};

export function useFriendshipsQuery() {
    return useQuery({
        queryKey: FRIENDSHIPS_QUERY_KEY,
        queryFn: async (): Promise<FriendshipRow[]> => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return [];

            const { data, error } = await supabase
                .from("friendships")
                .select(
                    "id, requester_id, addressee_id, status, created_at, requester:profiles!friendships_requester_id_fkey(id, username), addressee:profiles!friendships_addressee_id_fkey(id, username)",
                )
                .order("created_at", { ascending: false });

            if (error) throw error;

            return ((data ?? []) as unknown as RawFriendshipRow[])
                .map((row): FriendshipRow | null => {
                    const isRequester = row.requester_id === user.id;
                    const other = isRequester ? row.addressee : row.requester;
                    if (!other?.username) return null;

                    return {
                        id: row.id,
                        status: row.status,
                        created_at: row.created_at,
                        direction: isRequester ? "outgoing" : "incoming",
                        profile: { id: other.id, username: other.username },
                    };
                })
                .filter((row): row is FriendshipRow => row !== null);
        },
    });
}

export function useFriendProfileQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["profile", "friend", friendId],
        enabled: !!friendId,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("profiles")
                .select(
                    "id, username, favorite_book_title, favorite_book_author",
                )
                .eq("id", friendId as string)
                .single();
            if (error) throw error;
            return data as {
                id: string;
                username: string | null;
                favorite_book_title: string | null;
                favorite_book_author: string | null;
            };
        },
    });
}

export function useSearchProfiles(query: string) {
    const trimmed = query.trim();
    return useQuery({
        queryKey: ["profiles", "search", trimmed],
        queryFn: async () => {
            const { data, error } = await supabase.rpc("search_profiles", {
                p_query: trimmed,
            });
            if (error) throw error;
            return (data ?? []) as PublicProfile[];
        },
        enabled: trimmed.length >= 2,
    });
}

export function useSendFriendRequest() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (addresseeId: string) => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            const { error } = await supabase
                .from("friendships")
                .insert({ requester_id: user.id, addressee_id: addresseeId });

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: FRIENDSHIPS_QUERY_KEY });
        },
    });
}

export function useRespondToFriendRequest() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({
            friendshipId,
            accept,
        }: {
            friendshipId: string;
            accept: boolean;
        }) => {
            if (accept) {
                const { error } = await supabase
                    .from("friendships")
                    .update({ status: "accepted" })
                    .eq("id", friendshipId);
                if (error) throw error;

                // Fire-and-forget: don't make the user wait on this extra
                // round-trip, the friendship update itself already succeeded.
                // Only ever shows a toast to the person who just accepted —
                // the evaluate-friendship-badge Edge Function only reports the
                // caller's own newly-earned badge(s), never the other side's.
                void (async () => {
                    try {
                        const { data: newBadges, error: badgeError } =
                            await supabase.functions.invoke(
                                "evaluate-friendship-badge",
                                { body: { friendshipId } },
                            );
                        if (badgeError) throw badgeError;
                        if (newBadges?.length) {
                            queryClient.invalidateQueries({
                                queryKey: BADGES_QUERY_KEY,
                            });
                            showBadgeToasts(newBadges as Badge[]);
                        }
                    } catch (badgeError) {
                        reportError(
                            "Error evaluating friendship badge:",
                            badgeError,
                        );
                    }
                })();
                return;
            }

            const { error } = await supabase
                .from("friendships")
                .delete()
                .eq("id", friendshipId);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: FRIENDSHIPS_QUERY_KEY });
        },
    });
}

export function useRemoveFriendship() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (friendshipId: string) => {
            const { error } = await supabase
                .from("friendships")
                .delete()
                .eq("id", friendshipId);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: FRIENDSHIPS_QUERY_KEY });
        },
    });
}
