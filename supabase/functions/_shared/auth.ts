import { createClient } from "npm:@supabase/supabase-js@2";

// SUPABASE_SERVICE_ROLE_KEY (a single JWT string) is deprecated in favor of
// SUPABASE_SECRET_KEYS, a JSON dict of the project's active secret keys —
// this replaces it project-wide now that legacy API keys are disabled.
// Exported so testSupport.ts's local test client can build the same way.
export function getSecretKey(): string {
    return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
}

export type CallerResult =
    | { userId: string; errorResponse?: undefined }
    | { userId?: undefined; errorResponse: Response };

// Resolves the calling user's id from their forwarded JWT,
// the Edge Function equivalent of a `security definer` SQL function
// only ever trusting auth.uid(), never a client-supplied id.
export async function verifyCaller(req: Request): Promise<CallerResult> {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
        return {
            errorResponse: new Response(
                JSON.stringify({ error: "Missing Authorization header" }),
                {
                    status: 401,
                    headers: { "Content-Type": "application/json" },
                },
            ),
        };
    }

    const userClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } },
    );

    const {
        data: { user },
        error,
    } = await userClient.auth.getUser();

    if (error || !user) {
        return {
            errorResponse: new Response(
                JSON.stringify({ error: "Unauthorized" }),
                {
                    status: 401,
                    headers: { "Content-Type": "application/json" },
                },
            ),
        };
    }

    return { userId: user.id };
}

// Create a second client, this time using the secret key (not the user's key)
// This client has read/write access to the tables, bypassing RLS
export function serviceRoleClient() {
    return createClient(Deno.env.get("SUPABASE_URL")!, getSecretKey());
}

// For functions only ever called by pg_cron, never by the app — checks the
// caller presented the project's actual secret key as its bearer token,
// rather than verifying a user JWT via auth.getUser() (there's no "user"
// here). These functions have "Verify JWT with legacy secret" turned off in
// config.toml/the dashboard — the secret key isn't a JWT, so that platform
// gate would reject it before this code even runs; this check is the only
// auth these functions get, and it's why it must stay strict.
export function verifyServiceRole(req: Request): { errorResponse?: Response } {
    const authHeader = req.headers.get("Authorization");
    const expected = `Bearer ${getSecretKey()}`;
    if (authHeader !== expected) {
        return {
            errorResponse: new Response(
                JSON.stringify({ error: "Unauthorized" }),
                {
                    status: 401,
                    headers: { "Content-Type": "application/json" },
                },
            ),
        };
    }
    return {};
}
