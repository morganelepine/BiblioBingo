import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { getSecretKey } from "./auth.ts";
import type { BadgeCriteria } from "./types.ts";

// Points at the LOCAL Postgres started by `supabase start`, never the hosted project,
// populated by scripts/test-functions.mjs (via `supabase status`) before `deno test` runs.
// See the "test:functions" npm script in APP/package.json.
export function getLocalServiceClient(): SupabaseClient {
    const url = Deno.env.get("SUPABASE_URL");
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (!url || !secretKeys) {
        throw new Error(
            "SUPABASE_URL / SUPABASE_SECRET_KEYS are not set. Run tests via " +
                "`npm run test:functions` (from APP/) with `supabase start` already " +
                "running, rather than calling `deno test` directly.",
        );
    }
    return createClient(url, getSecretKey());
}

// Creates a throwaway user via the local Auth server.
// `handle_new_user()` (schema.sql) fires the same way it would in production,
// so this also creates a matching `profiles` row automatically.
// `cleanup` only needs to delete the auth user
// `profiles.id` and `user_badges.user_id` both have `on delete cascade` foreign keys onto `auth.users`,
// so everything created during the test is removed with it.
export async function createTestUser(
    db: SupabaseClient,
): Promise<{ userId: string; cleanup: () => Promise<void> }> {
    const { data, error } = await db.auth.admin.createUser({
        email: `test-${crypto.randomUUID()}@example.com`,
        email_confirm: true,
    });
    if (error || !data.user) {
        throw error ?? new Error("Failed to create test user");
    }

    const userId = data.user.id;
    return {
        userId,
        cleanup: async () => {
            const { error: deleteError } =
                await db.auth.admin.deleteUser(userId);
            if (deleteError) throw deleteError;
        },
    };
}

// Wraps the getLocalServiceClient() + createTestUser() + try/finally boilerplate every integration test repeats
// A test only needs to provide the part specific to it
export async function withTestUser(
    fn: (db: SupabaseClient, userId: string) => Promise<void>,
): Promise<void> {
    const db = getLocalServiceClient();
    const { userId, cleanup } = await createTestUser(db);
    try {
        await fn(db, userId);
    } finally {
        await cleanup();
    }
}

// Creates a throwaway grid for a test user.
// bingo_templates isn't seeded by schema.sql (it's backoffice-managed),
// so tests create their own disposable template to satisfy user_bingos.template_id's FK.
export async function createTestBingo(
    db: SupabaseClient,
    userId: string,
    options: {
        gridSize?: number;
        isMain?: boolean;
        createdAt?: string;
        // "thematic" for tests exercising grant_thematic_bingo_joker's kind check;
        // every other test wants the default "constant".
        kind?: "constant" | "thematic";
    } = {},
): Promise<{
    userBingoId: string;
    templateId: string;
    cleanup: () => Promise<void>;
}> {
    const gridSize = options.gridSize ?? 12;

    const { data: template, error: templateError } = await db
        .from("bingo_templates")
        .insert({
            title: `test-template-${crypto.randomUUID()}`,
            grid_size: gridSize,
            kind: options.kind ?? "constant",
            valid_from: "2000-01-01",
            valid_until: "2999-12-31",
        })
        .select("id")
        .single();
    if (templateError) throw templateError;

    const { data: bingo, error: bingoError } = await db
        .from("user_bingos")
        .insert({
            user_id: userId,
            template_id: template.id,
            title: `test-bingo-${crypto.randomUUID()}`,
            grid_size: gridSize,
            is_main: options.isMain ?? false,
            ...(options.createdAt && { created_at: options.createdAt }),
        })
        .select("id")
        .single();
    if (bingoError) throw bingoError;

    return {
        userBingoId: bingo.id as string,
        templateId: template.id as string,
        cleanup: async () => {
            // Deleted explicitly (not left to the test user's cascade delete)
            // so the template — `on delete restrict` —
            // can be removed right after, in the same cleanup call.
            await db.from("user_bingos").delete().eq("id", bingo.id);
            await db.from("bingo_templates").delete().eq("id", template.id);
        },
    };
}

export async function createTestCell(
    db: SupabaseClient,
    userBingoId: string,
    themeId: string,
    position: number,
    options: {
        completed?: boolean;
        bookTitle?: string;
        bookAuthor?: string;
        // Only takes effect set on insert — a `before update` trigger
        // forces `updated_at` back to now() on any later update.
        updatedAt?: string;
    } = {},
): Promise<string> {
    const { data, error } = await db
        .from("user_bingo_cells")
        .insert({
            user_bingo_id: userBingoId,
            theme_id: themeId,
            position,
            completed: options.completed ?? false,
            book_title: options.bookTitle ?? null,
            book_author: options.bookAuthor ?? null,
            ...(options.updatedAt && { updated_at: options.updatedAt }),
        })
        .select("id")
        .single();
    if (error) throw error;
    return data.id as string;
}

// Sets notification-related profile fields for a test user
// (handle_new_user() already created the profiles row — this just updates it).
export async function updateTestProfile(
    db: SupabaseClient,
    userId: string,
    fields: {
        notificationsEnabled?: boolean;
        expoPushToken?: string | null;
        lastReminderSentAt?: string | null;
    },
): Promise<void> {
    const { error } = await db
        .from("profiles")
        .update({
            ...(fields.notificationsEnabled !== undefined && {
                notifications_enabled: fields.notificationsEnabled,
            }),
            ...(fields.expoPushToken !== undefined && {
                expo_push_token: fields.expoPushToken,
            }),
            ...(fields.lastReminderSentAt !== undefined && {
                last_reminder_sent_at: fields.lastReminderSentAt,
            }),
        })
        .eq("id", userId);
    if (error) throw error;
}

// Looks up a real theme id for a category from schema.sql's seed,
// rather than hardcoding a UUID that would silently go stale if the seed changes.
export async function getThemeIdForCategory(
    db: SupabaseClient,
    category: string,
): Promise<string> {
    const { data, error } = await db
        .from("themes")
        .select("id")
        .eq("category", category)
        .limit(1)
        .single();
    if (error) throw error;
    return data.id as string;
}

// Inserts a disposable badge with a custom criteria,
// used when the real seeded catalogue's threshold is impractical to reach in a test
// (e.g. oeil-de-lynx/jeu-de-mots need 15 completed cells).
export async function insertBadge(
    db: SupabaseClient,
    criteria: BadgeCriteria,
): Promise<{ badgeId: string; cleanup: () => Promise<void> }> {
    const code = `test-badge-${crypto.randomUUID()}`;
    const { data, error } = await db
        .from("badges")
        .insert({ code, label: code, description: code, criteria })
        .select("id")
        .single();
    if (error) throw error;

    const badgeId = data.id as string;
    return {
        badgeId,
        // Cascades to user_badges via its `on delete cascade` FK onto badges.
        cleanup: async () => {
            await db.from("badges").delete().eq("id", badgeId);
        },
    };
}
