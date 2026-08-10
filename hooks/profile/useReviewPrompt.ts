import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useProfileQuery } from "./useProfile";

const PROFILE_KEY = ["profile"] as const;

/**
 * Whether the "Tu aimes BiblioBingo ?" popup should be shown:
 * only ever once per account, tracked by profiles.review_prompt_responded_at
 * (see supabase/migrations/20260809180000_add_review_prompt.sql).
 * Callers (useUpdateCell) still decide *when* to check this.
 */
export function useShouldShowReviewPrompt(): boolean {
    const { data: profile } = useProfileQuery();
    return !!profile && !profile.review_prompt_responded_at;
}

type RespondToReviewPromptInput = {
    liked: boolean;
    /** Only ever collected on the 👎 branch — see ReviewPromptModal's feedback step. */
    feedback?: string;
};

/**
 * Records the user's answer to the review prompt.
 * Liked=true also grants a Joker server-side (see the respond-to-review-prompt
 * Edge Function / _shared/respondToReviewPrompt.ts).
 */
export function useRespondToReviewPrompt() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ liked, feedback }: RespondToReviewPromptInput) => {
            const { error } = await supabase.functions.invoke(
                "respond-to-review-prompt",
                { body: { liked, feedback: feedback ?? null } },
            );
            if (error) throw error;
        },
        onSuccess: (_data, { liked }) => {
            queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
            if (liked) {
                // Literal key rather than importing CARDS_QUERY_KEY from
                // useCards: that file imports BINGO_QUERY_KEY from
                // useBingos, which imports this hook — an actual import
                // would be circular. Matches useBingos' own ["cards"]
                // invalidation for the same reason.
                queryClient.invalidateQueries({ queryKey: ["cards"] });
            }
        },
    });
}
