import { serviceRoleClient, verifyServiceRole } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { sendInactivityReminders } from "../_shared/sendInactivityReminders.ts";

// Never called by the app — only by pg_cron
Deno.serve(async (req) => {
    const { errorResponse } = verifyServiceRole(req);
    if (errorResponse) return errorResponse;

    try {
        const result = await sendInactivityReminders(serviceRoleClient());
        return new Response(JSON.stringify(result), {
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("send-inactivity-reminders failed:", error);
        await captureError(error, { function: "send-inactivity-reminders" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
