import type { ClientBase } from "pg";

// Run inside the target transaction, after the copy: one failed check and the
// whole copy is rolled back, dry run or not.

export type CheckResult = { check: string; ok: boolean; detail: string };

// Content fingerprints: md5 of each row's key columns, sorted by id, computed
// by the same query on both sides (both sessions in UTC). Columns the copy
// transforms on purpose (periods, granted_reason, accounts) are left out.
const FINGERPRINTS: Record<string, string> = {
    bingo_templates: `id::text || '|' || title || '|' || grid_size || '|' || kind::text || '|' ||
        valid_from::text || '|' || valid_until::text || '|' || coalesce(archived_at::text, '')`,
    bingo_template_cells: `id::text || '|' || template_id::text || '|' || position || '|' || theme_id::text`,
    profiles: `id::text || '|' || coalesce(username, '') || '|' || is_admin || '|' ||
        coalesce(main_user_bingo_id::text, '') || '|' || coalesce(expo_push_token, '') || '|' ||
        notifications_enabled || '|' || coalesce(favorite_book_title, '')`,
    user_bingos: `id::text || '|' || user_id::text || '|' || template_id::text || '|' ||
        grid_size || '|' || coalesce(extended_until::text, '') || '|' || created_at::text`,
    user_bingo_cells: `id::text || '|' || user_bingo_id::text || '|' || position || '|' ||
        theme_id::text || '|' || completed || '|' || coalesce(completion_source, '') || '|' ||
        coalesce(book_title, '') || '|' || coalesce(book_rating::text, '') || '|' ||
        coalesce(book_note, '') || '|' || coalesce(read_at::text, '') || '|' ||
        coalesce(suggested_book_title, '')`,
    user_books: `id::text || '|' || user_id::text || '|' || status::text || '|' || book_title || '|' ||
        coalesce(book_rating::text, '') || '|' || coalesce(read_at::text, '') || '|' ||
        coalesce(linked_cell_id::text, '')`,
    user_badges: `id::text || '|' || user_id::text || '|' || badge_id::text || '|' || earned_at::text`,
    user_cards: `id::text || '|' || user_id::text || '|' || card_type_id::text || '|' ||
        status::text || '|' || coalesce(used_on_user_bingo_cell_id::text, '') || '|' ||
        created_at::text`,
    friendships: `id::text || '|' || requester_id::text || '|' || addressee_id::text || '|' || status`,
};

// Every fingerprint in one query per database.
async function fingerprints(client: ClientBase): Promise<Record<string, string>> {
    const tables = Object.keys(FINGERPRINTS);
    const columns = tables.map(
        (table, i) =>
            `(SELECT md5(string_agg(${FINGERPRINTS[table]}, ',' ORDER BY id))
              FROM public."${table}") AS "f${i}"`,
    );
    const { rows } = await client.query<Record<string, string | null>>(
        `SELECT ${columns.join(", ")}`,
    );
    return Object.fromEntries(
        tables.map((table, i) => [table, rows[0]![`f${i}`] ?? "(empty)"]),
    );
}

async function zero(client: ClientBase, check: string, sql: string): Promise<CheckResult> {
    const { rows } = await client.query<{ count: string }>(sql);
    const count = Number(rows[0]!.count);
    return { check, ok: count === 0, detail: `${count} found` };
}

export async function verifyCopy(
    source: ClientBase,
    target: ClientBase,
    counts: { target: string; source: number; after: number }[],
): Promise<CheckResult[]> {
    const results: CheckResult[] = counts.map(({ target: table, source, after }) => ({
        check: `count ${table}`,
        ok: source === after,
        detail: `${source} → ${after}`,
    }));

    const [from, to] = [await fingerprints(source), await fingerprints(target)];
    for (const table of Object.keys(FINGERPRINTS)) {
        const same = from[table] === to[table];
        results.push({
            check: `content ${table}`,
            ok: same,
            detail: same ? "same" : "differs",
        });
    }

    results.push(
        await zero(
            target,
            "main grid owned by its profile",
            `SELECT count(*) FROM profiles p
             JOIN user_bingos ub ON ub.id = p.main_user_bingo_id
             WHERE ub.user_id <> p.id`,
        ),
        await zero(
            target,
            "every user has a password",
            `SELECT count(*) FROM users u
             WHERE NOT EXISTS (SELECT 1 FROM accounts a
                 WHERE a.user_id = u.id AND a.provider_id = 'credential' AND a.password LIKE '$2%')`,
        ),
        await zero(
            target,
            "no legacy size-tier reason left",
            `SELECT count(*) FROM user_cards WHERE granted_reason = 'main_grid_tier'`,
        ),
    );
    return results;
}
