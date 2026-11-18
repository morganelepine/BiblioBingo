// Copies the Supabase prod data (accounts included) into a Neon branch.
//
//   npm run migrate-data -- --confirm-host=<host of DIRECT_URL> [--dry-run]
//
// Source: SUPABASE_SOURCE_URL, read in one READ ONLY transaction (consistent
// snapshot, nothing can be written to Supabase). Target: DIRECT_URL.
// --dry-run copies everything inside a transaction, reports, then rolls back.
// Idempotent: rows are upserted by id, nothing is ever deleted.
// Only hosts are ever printed, never a full connection string.

import pg from "pg";
import { countRows } from "./migrateData/sql.js";
import { verifyCopy } from "./migrateData/checks.js";
import { copyPlayersData } from "./migrateData/playersData.js";
import { copyCatalogueAndAccounts } from "./migrateData/steps.js";

// Dates and timestamps read as text and written back untouched. Parsed into a
// JS Date, a DATE lands on local midnight (a day off in some time zones) and a
// TIMESTAMPTZ loses its microseconds (Date stops at the millisecond).
for (const type of [pg.types.builtins.DATE, pg.types.builtins.TIMESTAMPTZ]) {
    pg.types.setTypeParser(type, (value) => value);
}

try {
    process.loadEnvFile();
} catch {}

// Supabase table → Neon table, in copy order (foreign keys first).
const TABLES: [source: string, target: string][] = [
    ["auth.users", "users"],
    ["auth.users", "accounts"],
    ["public.cards", "cards"],
    ["public.badges", "badges"],
    ["public.themes", "themes"],
    ["public.bingo_templates", "bingo_templates"],
    ["public.bingo_template_cells", "bingo_template_cells"],
    ["public.app_version_requirements", "app_version_requirements"],
    ["public.profiles", "profiles"],
    ["public.user_bingos", "user_bingos"],
    ["public.user_bingo_cells", "user_bingo_cells"],
    ["public.user_books", "user_books"],
    ["public.user_badges", "user_badges"],
    ["public.user_cards", "user_cards"],
    ["public.friendships", "friendships"],
];

function hostOf(name: string): string {
    const url = process.env[name];
    if (!url) throw new Error(`${name} is not set (see .env.example)`);
    try {
        return new URL(url).host;
    } catch {
        // Node's own error would print the whole URL, password included.
        throw new Error(
            `${name} is not a valid URL: special characters in the password ` +
                "must be percent-encoded (? → %3F, # → %23, @ → %40, / → %2F…)",
        );
    }
}

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const confirmedHost = args
    .find((arg) => arg.startsWith("--confirm-host="))
    ?.split("=")[1];

const sourceHost = hostOf("SUPABASE_SOURCE_URL");
const targetHost = hostOf("DIRECT_URL");
if (confirmedHost !== targetHost) {
    console.error(`Refusing to write to ${targetHost}: pass --confirm-host=${targetHost}`);
    process.exit(1);
}
if (sourceHost === targetHost) {
    console.error("Source and target are the same database.");
    process.exit(1);
}

const source = new pg.Client({ connectionString: process.env.SUPABASE_SOURCE_URL });
const target = new pg.Client({ connectionString: process.env.DIRECT_URL });

function countAll(client: pg.Client, side: 0 | 1) {
    return countRows(client, [...new Set(TABLES.map((pair) => pair[side]))]);
}

console.log(`Source: ${sourceHost} (read only)`);
console.log(`Target: ${targetHost}${dryRun ? " (dry run: rolled back)" : ""}`);

// A query on a client that never connected waits forever: only roll back
// the transactions that actually started.
let sourceOpen = false;
let targetOpen = false;
try {
    await source.connect();
    // Same time zone on both sides: timestamps are compared as text by the checks.
    await source.query("SET TIME ZONE 'UTC'");
    await source.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    sourceOpen = true;
    await target.connect();
    await target.query("SET TIME ZONE 'UTC'");
    await target.query("BEGIN");
    targetOpen = true;

    const sourceCounts = await countAll(source, 0);
    const before = await countAll(target, 1);

    console.table([
        ...(await copyCatalogueAndAccounts(source, target)),
        ...(await copyPlayersData(source, target)),
    ]);

    const after = await countAll(target, 1);
    const counts = TABLES.map(([from, to]) => ({
        target: to,
        source: sourceCounts[from]!,
        before: before[to]!,
        after: after[to]!,
    }));
    console.table(counts);

    const checks = await verifyCopy(source, target, counts);
    console.table(checks);
    const failed = checks.filter((check) => !check.ok);
    if (failed.length) {
        throw new Error(`${failed.length} check(s) failed: ${failed.map((c) => c.check).join(", ")}`);
    }

    await target.query(dryRun ? "ROLLBACK" : "COMMIT");
    targetOpen = false;
    console.log(dryRun ? "Dry run: nothing written." : "Committed.");
} catch (error) {
    if (targetOpen) await target.query("ROLLBACK").catch(() => undefined);
    // The message only: a pg error can carry connection details.
    console.error(
        "Migration failed, nothing written:",
        error instanceof Error ? error.message : error,
    );
    process.exitCode = 1;
} finally {
    if (sourceOpen) await source.query("ROLLBACK").catch(() => undefined);
    await source.end().catch(() => undefined);
    await target.end().catch(() => undefined);
}
