import * as Sentry from "npm:@sentry/deno@^8";

let initialized = false;

// Called once per isolate (module scope), not per-request
// Deno.env values are constant for the isolate's lifetime.
function ensureInit() {
    if (initialized) return;
    initialized = true;
    Sentry.init({
        dsn: Deno.env.get("SENTRY_DSN"),
        // Default integrations assume a long-lived Node process;
        // disabled here since Edge Function isolates can be reused across unrelated requests,
        // which would otherwise leak scope between them.
        defaultIntegrations: false,
        tracesSampleRate: 0,
    });
}

// Edge Function isolates terminate right after the response is returned,
// so the event must be flushed before that — fire-and-forget would drop it.
export async function captureError(
    error: unknown,
    context: Record<string, unknown>,
) {
    ensureInit();
    Sentry.captureException(error, { extra: context });
    await Sentry.flush(2000);
}
