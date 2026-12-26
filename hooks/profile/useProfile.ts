import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { reportError } from "../../lib/reportError";
import {
    clearPendingPushToken,
    getPendingPushToken,
} from "../../lib/pendingPushToken";
import { queryClient as globalQueryClient } from "../../query/queryClient";
import { PROFILE_QUERY_KEY } from "../../query/keys";
import { PERSISTED_QUERY } from "../../query/persistence";
import { BADGES_QUERY_KEY } from "./useBadges";
import { Badge, Profile } from "../../types";
import { useAuth } from "../useAuth";

export function useProfileQuery() {
    const { user } = useAuth();
    return useQuery({
        ...PERSISTED_QUERY,
        queryKey: PROFILE_QUERY_KEY,
        enabled: !!user,
        queryFn: () => api<Profile>("GET", "/me"),
    });
}

// What PATCH /me accepts; anything else (is_admin, main grid…) is refused server-side.
type ProfileChanges = Partial<
    Pick<
        Profile,
        | "username"
        | "favorite_book_title"
        | "favorite_book_author"
        | "show_book_covers"
        | "notifications_enabled"
    >
> & { expo_push_token?: string };

// Answers with the updated profile, cached as is (no refetch).
function updateProfile(changes: ProfileChanges): Promise<Profile> {
    return api<Profile>("PATCH", "/me", changes);
}

function cacheProfile(profile: Profile) {
    globalQueryClient.setQueryData(PROFILE_QUERY_KEY, profile);
}

/** 409 when the username is taken. */
export function useUpdateUsername() {
    return useMutation({
        mutationFn: (username: string) => updateProfile({ username }),
        onSuccess: cacheProfile,
    });
}

export function useUpdateFavoriteBook() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({
            title,
            author,
        }: {
            title: string;
            author: string;
        }): Promise<Badge[]> => {
            cacheProfile(
                await updateProfile({
                    favorite_book_title: title,
                    favorite_book_author: author,
                }),
            );

            // Unlike useUpdateCell, this is awaited rather than
            // fire-and-forget: setting a favorite book is a deliberate,
            // low-frequency action (not a hot path), and the caller
            // needs the result to decide whether to show a badge toast.
            try {
                return await api<Badge[]>(
                    "POST",
                    "/me/favorite-book/evaluate-badges",
                );
            } catch (error) {
                reportError("Error evaluating favorite book badge:", error);
                return [];
            }
        },
        onSuccess: (newBadges) => {
            if (newBadges.length) {
                void queryClient.invalidateQueries({
                    queryKey: BADGES_QUERY_KEY,
                });
            }
        },
    });
}

export function useUpdateShowBookCovers() {
    return useMutation({
        mutationFn: (enabled: boolean) =>
            updateProfile({ show_book_covers: enabled }),
        onSuccess: cacheProfile,
    });
}

// The server deletes the account and everything attached to it; the caller
// then signs out locally (the session no longer exists server-side).
export function useDeleteAccount() {
    return useMutation({
        mutationFn: () => api<void>("DELETE", "/me"),
    });
}

function updateNotificationsProfile({
    enabled,
    expoPushToken,
}: {
    enabled: boolean;
    expoPushToken?: string;
}): Promise<Profile> {
    return updateProfile({
        notifications_enabled: enabled,
        ...(expoPushToken && { expo_push_token: expoPushToken }),
    });
}

export function useUpdateNotificationsEnabled() {
    return useMutation({
        mutationFn: updateNotificationsProfile,
        onSuccess: cacheProfile,
    });
}

export async function applyPendingPushToken(): Promise<void> {
    const token = await getPendingPushToken();
    if (!token) return;
    try {
        cacheProfile(
            await updateNotificationsProfile({
                enabled: true,
                expoPushToken: token,
            }),
        );
        await clearPendingPushToken();
    } catch (error) {
        reportError("Error applying pending push token:", error);
    }
}
