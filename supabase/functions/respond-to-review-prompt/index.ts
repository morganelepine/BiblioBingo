import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { respondToReviewPrompt } from "../_shared/respondToReviewPrompt.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        const { liked, feedback } = await req.json();
        if (typeof liked !== "boolean") {
            return new Response(JSON.stringify({ error: "Missing liked" }), {
                status: 400,
                headers: { "Content-Type": "application/json" },
            });
        }

        await respondToReviewPrompt(
            serviceRoleClient(),
            caller.userId,
            liked,
            typeof feedback === "string" ? feedback : null,
        );
        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("respond-to-review-prompt failed:", error);
        await captureError(error, { function: "respond-to-review-prompt" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
