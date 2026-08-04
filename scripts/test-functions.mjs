import { execSync, spawnSync } from "node:child_process";

// Reads the local Supabase stack's URL/keys (started via `supabase start`)
// and forwards them to `deno test` under the same env var names
// the deployed Edge Functions read in production (SUPABASE_URL, etc.)
function readLocalSupabaseEnv() {
    const output = execSync("npx supabase status -o env", { encoding: "utf8" });
    const vars = {};
    for (const line of output.split("\n")) {
        const match = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
        if (match) vars[match[1]] = match[2];
    }
    return vars;
}

const localEnv = readLocalSupabaseEnv();
const env = {
    ...process.env,
    SUPABASE_URL: localEnv.API_URL,
    SUPABASE_ANON_KEY: localEnv.ANON_KEY,
    // Mirrors the JSON dict shape the deployed functions read in production
    // (SUPABASE_SECRET_KEYS) — the local stack only exposes a plain
    // SECRET_KEY string, so it's wrapped here under the same "default" key.
    SUPABASE_SECRET_KEYS: localEnv.SECRET_KEY
        ? JSON.stringify({ default: localEnv.SECRET_KEY })
        : undefined,
};

if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEYS) {
    console.error(
        "Could not read the local Supabase URL/secret key from " +
            "`supabase status -o env`. Make sure `supabase start` is running first. " +
            "If this keeps failing, run `npx supabase status -o env` yourself and " +
            "check the actual variable names against the ones this script expects " +
            "(API_URL, ANON_KEY, SECRET_KEY) — they can differ across CLI versions.",
    );
    process.exit(1);
}

const result = spawnSync(
    "deno",
    ["test", "--allow-net", "--allow-env", "supabase/functions/_shared"],
    { stdio: "inherit", env },
);
process.exit(result.status ?? 1);
