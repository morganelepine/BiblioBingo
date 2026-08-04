import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { evaluateCellBadges } from "../_shared/evaluateCellBadges.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        const { cellId } = await req.json();
        if (typeof cellId !== "string") {
            return new Response(JSON.stringify({ error: "Missing cellId" }), {
                status: 400,
                headers: { "Content-Type": "application/json" },
            });
        }

        const newBadges = await evaluateCellBadges(serviceRoleClient(), cellId, caller.userId);
        return new Response(JSON.stringify(newBadges), {
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("evaluate-cell-badges failed:", error);
        await captureError(error, { function: "evaluate-cell-badges" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
