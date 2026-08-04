import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

type ConstantEdition = { id: string; title: string; grid_size: number };

interface RenewableUser {
    userId: string;
    edition: ConstantEdition;
}

function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

// All constant templates currently in their validity window, indexed by grid_size
async function getCurrentEditionsByGridSize(
    db: SupabaseClient,
): Promise<Map<number, ConstantEdition>> {
    const { data, error } = await db
        .from("bingo_templates")
        .select("id, title, grid_size")
        .eq("kind", "constant")
        .lte("valid_from", todayIso())
        .gte("valid_until", todayIso());
    if (error) throw error;

    const byGridSize = new Map<number, ConstantEdition>();
    for (const template of data ?? []) {
        byGridSize.set(
            template.grid_size as number,
            template as ConstantEdition,
        );
    }
    return byGridSize;
}

// Every user whose main grid is a constant template that has expired,
// paired with the current edition of the same grid_size —
// skipped if the admin hasn't published this year's edition of that series yet.
async function getRenewableUsers(db: SupabaseClient): Promise<RenewableUser[]> {
    const { data: profiles, error: profilesError } = await db
        .from("profiles")
        .select("id, main_user_bingo_id")
        .not("main_user_bingo_id", "is", null);
    if (profilesError) throw profilesError;
    if (!profiles || profiles.length === 0) return [];

    const mainBingoIds = profiles.map((p) => p.main_user_bingo_id as string);
    const { data: mainBingos, error: mainBingosError } = await db
        .from("user_bingos")
        .select("id, template_id")
        .in("id", mainBingoIds);
    if (mainBingosError) throw mainBingosError;

    const templateIds = [
        ...new Set((mainBingos ?? []).map((b) => b.template_id as string)),
    ];
    if (templateIds.length === 0) return [];

    const { data: templates, error: templatesError } = await db
        .from("bingo_templates")
        .select("id, kind, grid_size, valid_until")
        .in("id", templateIds);
    if (templatesError) throw templatesError;

    const templateById = new Map(
        (templates ?? []).map((t) => [t.id as string, t]),
    );
    const templateByBingoId = new Map(
        (mainBingos ?? []).flatMap((b) => {
            const template = templateById.get(b.template_id as string);
            return template ? [[b.id as string, template] as const] : [];
        }),
    );
    const currentEditionsByGridSize = await getCurrentEditionsByGridSize(db);

    const renewable: RenewableUser[] = [];
    for (const profile of profiles) {
        const template = templateByBingoId.get(
            profile.main_user_bingo_id as string,
        );
        if (template?.kind !== "constant") continue;
        if ((template.valid_until as string) >= todayIso()) continue;

        const edition = currentEditionsByGridSize.get(
            template.grid_size as number,
        );
        if (!edition || edition.id === template.id) continue;

        renewable.push({ userId: profile.id as string, edition });
    }
    return renewable;
}

// Creates the user's user_bingos row for the current edition
// and points profiles.main_user_bingo_id at it —
// the sync_main_bingo_is_main trigger then flips is_main on both rows.
async function renewOne(
    db: SupabaseClient,
    user: RenewableUser,
): Promise<void> {
    const { data: inserted, error: insertError } = await db
        .from("user_bingos")
        .insert({
            user_id: user.userId,
            template_id: user.edition.id,
            title: user.edition.title,
            grid_size: user.edition.grid_size,
            is_main: false,
        })
        .select("id")
        .single();
    if (insertError) throw insertError;

    const { error: profileError } = await db
        .from("profiles")
        .update({ main_user_bingo_id: inserted.id })
        .eq("id", user.userId);
    if (profileError) throw profileError;
}

// Renews every user's main grid — always their sole constant grid —
// to the current year's edition of the same series once its template has expired.
// Meant to be called once a day by pg_cron, never by the app.
export async function renewConstantBingos(
    db: SupabaseClient,
): Promise<{ renewed: number; failed: number }> {
    const renewableUsers = await getRenewableUsers(db);

    const results = await Promise.allSettled(
        renewableUsers.map((user) => renewOne(db, user)),
    );

    let renewed = 0;
    let failed = 0;
    for (const result of results) {
        if (result.status === "fulfilled") {
            renewed++;
        } else {
            failed++;
            console.error(result.reason);
        }
    }

    // Logged (not just returned) so the summary shows up in the Edge
    // Function's logs even though nothing reads the HTTP response
    // pg_cron's net.http_post gets back.
    console.log(`renew-constant-bingo: ${renewed} renewed, ${failed} failed`);

    return { renewed, failed };
}
