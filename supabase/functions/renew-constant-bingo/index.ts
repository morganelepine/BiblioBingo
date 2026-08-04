// Supabase Edge Function that renews every user's main grid to the current
// year's edition of the same constant series once its template has expired.
// Never called by the app — only by pg_cron (see the net.http_post schedule
// documented near the bottom of schema.sql).

import { serviceRoleClient, verifyServiceRole } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { renewConstantBingos } from "../_shared/renewConstantBingo.ts";

Deno.serve(async (req) => {
    const { errorResponse } = verifyServiceRole(req);
    if (errorResponse) return errorResponse;

    try {
        const result = await renewConstantBingos(serviceRoleClient());
        return new Response(JSON.stringify(result), {
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("renew-constant-bingo failed:", error);
        await captureError(error, { function: "renew-constant-bingo" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
