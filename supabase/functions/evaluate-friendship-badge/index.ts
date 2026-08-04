import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { evaluateFriendshipBadge } from "../_shared/evaluateFriendshipBadge.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        const { friendshipId } = await req.json();
        if (typeof friendshipId !== "string") {
            return new Response(
                JSON.stringify({ error: "Missing friendshipId" }),
                {
                    status: 400,
                    headers: { "Content-Type": "application/json" },
                },
            );
        }

        const newBadges = await evaluateFriendshipBadge(
            serviceRoleClient(),
            friendshipId,
            caller.userId,
        );
        return new Response(JSON.stringify(newBadges), {
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("evaluate-friendship-badge failed:", error);
        await captureError(error, { function: "evaluate-friendship-badge" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
