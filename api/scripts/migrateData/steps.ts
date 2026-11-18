import type { ClientBase } from "pg";
import { type Row, upsertAll } from "./sql.js";
import {
    type SupabaseAuthUser,
    toAuthRows,
    translatePeriods,
} from "./transforms.js";

// One copy step per target table, in foreign-key order. Explicit SELECTs:
// the column lists are the contract between the two schemas.

async function copy(
    source: ClientBase,
    target: ClientBase,
    table: string,
    select: string,
    map: (row: Row) => Row = (row) => row,
): Promise<number> {
    const { rows } = await source.query<Row>(select);
    await upsertAll(target, table, rows.map(map));
    return rows.length;
}

// Supabase accounts → Better Auth users + email/password accounts.
async function copyAccounts(source: ClientBase, target: ClientBase) {
    const { rows } = await source.query<SupabaseAuthUser>(
        `SELECT id, email, email_confirmed_at, encrypted_password, created_at, updated_at
         FROM auth.users ORDER BY created_at`,
    );
    const pairs = rows.map(toAuthRows);
    await upsertAll(target, "users", pairs.map((pair) => pair.user));
    await upsertAll(target, "accounts", pairs.map((pair) => pair.account));

    // Copied like any other account, but worth a look before the switch.
    const { rows: odd } = await source.query<Record<string, string>>(
        `SELECT count(*) FILTER (WHERE deleted_at IS NOT NULL) AS deleted,
                count(*) FILTER (WHERE banned_until > now()) AS banned,
                count(*) FILTER (WHERE is_anonymous) AS anonymous,
                count(*) FILTER (WHERE email_confirmed_at IS NULL) AS unconfirmed
         FROM auth.users`,
    );
    return { copied: rows.length, notes: odd[0] };
}

export type StepReport = { step: string; rows: number; notes?: string };

export async function copyCatalogueAndAccounts(
    source: ClientBase,
    target: ClientBase,
): Promise<StepReport[]> {
    const reports: StepReport[] = [];
    const accounts = await copyAccounts(source, target);
    reports.push({
        step: "users + accounts",
        rows: accounts.copied,
        notes: Object.entries(accounts.notes ?? {})
            .map(([name, count]) => `${name}: ${count}`)
            .join(", "),
    });

    reports.push({
        step: "cards",
        rows: await copy(
            source,
            target,
            "cards",
            `SELECT id, code, label, description, icon, acquisition_rule, coming_soon, created_at
             FROM public.cards`,
        ),
    });
    reports.push({
        step: "badges",
        rows: await copy(
            source,
            target,
            "badges",
            `SELECT id, code, label, description, icon, criteria, created_at
             FROM public.badges`,
        ),
    });
    reports.push({
        step: "themes",
        rows: await copy(
            source,
            target,
            "themes",
            // ::text[]: pg doesn't split arrays of an enum it doesn't know.
            `SELECT id, label, category, periods::text[] AS periods,
                    recommended_book_title, recommended_book_author, created_at
             FROM public.themes`,
            (row) => ({ ...row, periods: translatePeriods(row.periods as string[] | null) }),
        ),
    });
    reports.push({
        step: "bingo_templates",
        rows: await copy(
            source,
            target,
            "bingo_templates",
            `SELECT id, title, grid_size, kind, valid_from, valid_until, created_by,
                    created_at, updated_at, archived_at
             FROM public.bingo_templates`,
        ),
    });
    reports.push({
        step: "bingo_template_cells",
        rows: await copy(
            source,
            target,
            "bingo_template_cells",
            `SELECT id, template_id, position, theme_id, created_at
             FROM public.bingo_template_cells`,
        ),
    });
    reports.push({
        step: "app_version_requirements",
        rows: await copy(
            source,
            target,
            "app_version_requirements",
            `SELECT id, min_supported_version, latest_version, update_message,
                    store_url_ios, store_url_android, updated_at
             FROM public.app_version_requirements`,
        ),
    });
    return reports;
}
