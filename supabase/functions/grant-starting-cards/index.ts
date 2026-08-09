import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { grantStartingCards } from "../_shared/grantStartingCards.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        await grantStartingCards(serviceRoleClient(), caller.userId);
        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("grant-starting-cards failed:", error);
        await captureError(error, { function: "grant-starting-cards" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
