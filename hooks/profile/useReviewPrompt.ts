import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { PROFILE_QUERY_KEY } from "../../query/keys";
import { useProfileQuery } from "./useProfile";

/**
 * Whether the "Tu aimes BiblioBingo ?" popup should be shown:
 * only ever once per account, tracked by profiles.review_prompt_responded_at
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
 * Liked=true also grants a Joker server-side.
 */
export function useRespondToReviewPrompt() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ liked, feedback }: RespondToReviewPromptInput) =>
            api<void>("POST", "/me/review-prompt", {
                liked,
                feedback: feedback ?? null,
            }),
        onSuccess: (_data, { liked }) => {
            void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
            if (liked) {
                // Literal key rather than importing CARDS_QUERY_KEY from
                // useCards: that file imports BINGO_QUERY_KEY from
                // useBingos, which imports this hook — an actual import
                // would be circular. Matches useBingos' own ["cards"]
                // invalidation for the same reason.
                void queryClient.invalidateQueries({ queryKey: ["cards"] });
            }
        },
    });
}
