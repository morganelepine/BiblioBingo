import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { showBadgeToasts } from "../../lib/appToast";
import { reportError } from "../../lib/reportError";
import { PERSISTED_QUERY } from "../../query/persistence";
import { Badge, FriendshipStatus, PublicProfile } from "../../types";
import { BADGES_QUERY_KEY } from "../profile/useBadges";
import { useAuth } from "../useAuth";
import { useDebouncedValue } from "../useDebouncedValue";

const FRIENDSHIPS_QUERY_KEY = ["friendships"] as const;

// The search route is rate-limited (30/min): wait for a pause in typing.
const SEARCH_DEBOUNCE_MS = 300;

export type FriendshipRow = {
    id: string;
    status: FriendshipStatus;
    created_at: string;
    direction: "incoming" | "outgoing";
    profile: PublicProfile;
};

/** Seen from the current user: the other person and who asked whom. */
export function useFriendshipsQuery() {
    const { user } = useAuth();
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: FRIENDSHIPS_QUERY_KEY,
        enabled: !!user,
        queryFn: () => api<FriendshipRow[]>("GET", "/friendships"),
    });
}

/** Readable once a request is pending or accepted, either way round. */
export function useFriendProfileQuery(friendId: string | undefined) {
    return useQuery({
        queryKey: ["profile", "friend", friendId],
        enabled: !!friendId,
        queryFn: () =>
            api<{
                id: string;
                username: string | null;
                favorite_book_title: string | null;
                favorite_book_author: string | null;
            }>("GET", `/friends/${friendId}/profile`),
    });
}

export function useSearchProfiles(query: string) {
    const trimmed = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
    return useQuery({
        queryKey: ["profiles", "search", trimmed],
        queryFn: () =>
            api<PublicProfile[]>(
                "GET",
                `/profiles/search?q=${encodeURIComponent(trimmed)}`,
            ),
        enabled: trimmed.length >= 2,
    });
}

/** 409 when the two are already linked (pending or accepted). */
export function useSendFriendRequest() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (addresseeId: string) =>
            api<void>("POST", "/friendships", { addressee_id: addresseeId }),
        // Also on a 409: the existing link then shows up in the list.
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: FRIENDSHIPS_QUERY_KEY });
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
            if (!accept) {
                await api<void>("DELETE", `/friendships/${friendshipId}`);
                return;
            }
            await api<void>("POST", `/friendships/${friendshipId}/accept`);

            // Fire-and-forget: don't make the user wait on this extra
            // round-trip, the friendship update itself already succeeded.
            // Only reports the caller's own newly-earned badge(s), never the other side's.
            void (async () => {
                try {
                    const newBadges = await api<Badge[]>(
                        "POST",
                        `/friendships/${friendshipId}/evaluate-badges`,
                    );
                    if (newBadges.length) {
                        void queryClient.invalidateQueries({
                            queryKey: BADGES_QUERY_KEY,
                        });
                        showBadgeToasts(newBadges);
                    }
                } catch (badgeError) {
                    reportError("Error evaluating friendship badge:", badgeError);
                }
            })();
        },
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: FRIENDSHIPS_QUERY_KEY });
        },
    });
}

export function useRemoveFriendship() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (friendshipId: string) =>
            api<void>("DELETE", `/friendships/${friendshipId}`),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: FRIENDSHIPS_QUERY_KEY });
        },
    });
}
