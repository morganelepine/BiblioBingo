import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { reportError } from "../../lib/reportError";
import {
    clearPendingPushToken,
    getPendingPushToken,
} from "../../lib/pendingPushToken";
import { queryClient as globalQueryClient } from "../../query/queryClient";
import { BADGES_QUERY_KEY } from "./useBadges";
import { Badge } from "../../types";

const PROFILE_KEY = ["profile"] as const;

export function useProfileQuery() {
    return useQuery({
        queryKey: PROFILE_KEY,
        queryFn: async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) return null;
            const { data, error } = await supabase
                .from("profiles")
                .select(
                    "id, username, is_admin, main_grid_size, main_user_bingo_id, favorite_book_title, favorite_book_author, notifications_enabled, show_book_covers, review_prompt_responded_at, review_prompt_liked",
                )
                .eq("id", user.id)
                .single();
            if (error) throw error;
            return data;
        },
    });
}

export function useUpdateUsername() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (username: string) => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");
            const { error } = await supabase
                .from("profiles")
                .update({ username })
                .eq("id", user.id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
        },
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
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");
            const { error } = await supabase
                .from("profiles")
                .update({
                    favorite_book_title: title,
                    favorite_book_author: author,
                })
                .eq("id", user.id);
            if (error) throw error;

            // Unlike useUpdateCell, this is awaited rather than
            // fire-and-forget: setting a favorite book is a deliberate,
            // low-frequency action (not a hot path), and the caller
            // needs the result to decide whether to show a badge toast
            // (FavoriteBookSection does; the welcome screen doesn't) —
            // see useUpdateFavoriteBook's callers.
            const { data: newBadges, error: badgeError } =
                await supabase.functions.invoke("evaluate-favorite-book-badge");
            if (badgeError) {
                reportError(
                    "Error evaluating favorite book badge:",
                    badgeError,
                );
                return [];
            }
            return (newBadges as Badge[] | null) ?? [];
        },
        onSuccess: (newBadges) => {
            queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
            if (newBadges.length) {
                queryClient.invalidateQueries({
                    queryKey: BADGES_QUERY_KEY,
                });
            }
        },
    });
}

export function useUpdateShowBookCovers() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (enabled: boolean) => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");
            const { error } = await supabase
                .from("profiles")
                .update({ show_book_covers: enabled })
                .eq("id", user.id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
        },
    });
}

// Deletes the auth user via the delete-account Edge Function
// (needs the service-role key, so it can't be done client-side).
// profiles/user_bingos/user_bingo_cells/user_books/user_badges/friendships
// all have `on delete cascade` foreign keys onto auth.users,
// so the rest of the user's data is removed by Postgres, not by this hook.
export function useDeleteAccount() {
    return useMutation({
        mutationFn: async () => {
            const { error } = await supabase.functions.invoke("delete-account");
            if (error) throw error;
        },
    });
}

async function updateNotificationsProfile({
    enabled,
    expoPushToken,
}: {
    enabled: boolean;
    expoPushToken?: string;
}): Promise<void> {
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");
    const { error } = await supabase
        .from("profiles")
        .update({
            notifications_enabled: enabled,
            ...(expoPushToken && { expo_push_token: expoPushToken }),
        })
        .eq("id", user.id);
    if (error) throw error;
}

export function useUpdateNotificationsEnabled() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateNotificationsProfile,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
        },
    });
}

export async function applyPendingPushToken(): Promise<void> {
    const token = await getPendingPushToken();
    if (!token) return;
    try {
        await updateNotificationsProfile({
            enabled: true,
            expoPushToken: token,
        });
        await clearPendingPushToken();
        globalQueryClient.invalidateQueries({ queryKey: PROFILE_KEY });
    } catch (error) {
        reportError("Error applying pending push token:", error);
    }
}
