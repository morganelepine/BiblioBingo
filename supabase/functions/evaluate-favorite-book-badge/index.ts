// This is a Supabase Edge Function that evaluates
// whether a user has earned the "Favorite Book" badge based on their reading activity.
// It verifies the caller's identity,
// interacts with the Supabase database to check the user's reading history,
// and returns any new badges earned.

import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { evaluateFavoriteBookBadge } from "../_shared/evaluateFavoriteBookBadge.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        const newBadges = await evaluateFavoriteBookBadge(
            serviceRoleClient(),
            caller.userId,
        );
        return new Response(JSON.stringify(newBadges), {
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("evaluate-favorite-book-badge failed:", error);
        await captureError(error, { function: "evaluate-favorite-book-badge" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
