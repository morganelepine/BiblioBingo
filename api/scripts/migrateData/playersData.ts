import type { ClientBase } from "pg";
import { copyTable, type Row, upsertAll } from "./sql.js";
import type { StepReport } from "./steps.js";
import { migrateGrantReason } from "./transforms.js";

// Players' data, after the catalogue and accounts (steps.ts), in foreign-key order.

async function copy(
    source: ClientBase,
    target: ClientBase,
    table: string,
    select: string,
    map?: (row: Row) => Row,
): Promise<StepReport> {
    return { step: table, rows: await copyTable(source, target, table, select, map) };
}

export async function copyPlayersData(
    source: ClientBase,
    target: ClientBase,
): Promise<StepReport[]> {
    const reports: StepReport[] = [];

    // Pass 1, without main_user_bingo_id (the grids don't exist yet). Leaving
    // the column out also means a rerun never blanks it.
    reports.push(
        await copy(
            source,
            target,
            "profiles",
            `SELECT id, username, is_admin, main_grid_size, favorite_book_title,
                    favorite_book_author, expo_push_token, notifications_enabled,
                    last_reminder_sent_at, show_book_covers, review_prompt_responded_at,
                    review_prompt_liked, review_prompt_feedback, created_at
             FROM public.profiles`,
        ),
    );

    // is_main isn't copied: the main grid is profiles.main_user_bingo_id alone.
    reports.push(
        await copy(
            source,
            target,
            "user_bingos",
            `SELECT id, user_id, template_id, title, grid_size, is_archived, archived_at,
                    extended_until, created_at, updated_at
             FROM public.user_bingos`,
        ),
    );

    // Pass 2: every profile row exists, so this only ever updates.
    const { rows: mains } = await source.query<Row>(
        `SELECT id, main_user_bingo_id FROM public.profiles
         WHERE main_user_bingo_id IS NOT NULL`,
    );
    await upsertAll(target, "profiles", mains);
    reports.push({ step: "profiles.main_user_bingo_id", rows: mains.length });

    reports.push(
        await copy(
            source,
            target,
            "user_bingo_cells",
            `SELECT id, user_bingo_id, position, theme_id, completed, completion_source,
                    book_title, book_author, book_rating, book_note, cover_url, read_at,
                    suggested_book_title, suggested_book_author, suggested_cover_url,
                    created_at, updated_at
             FROM public.user_bingo_cells`,
        ),
    );

    // After the cells: an idea can be pinned to one (linked_cell_id).
    reports.push(
        await copy(
            source,
            target,
            "user_books",
            `SELECT id, user_id, status, book_title, book_author, book_rating, book_note,
                    cover_url, read_at, linked_cell_id, created_at, updated_at
             FROM public.user_books`,
        ),
    );

    reports.push(
        await copy(
            source,
            target,
            "user_badges",
            `SELECT id, user_id, badge_id, earned_at FROM public.user_badges`,
        ),
    );

    // main_edition_start: start date of the edition of the owner's main grid,
    // which a legacy "main_grid_tier" reason gets tied to.
    reports.push(
        await copy(
            source,
            target,
            "user_cards",
            `SELECT uc.id, uc.user_id, uc.card_type_id, uc.status, uc.used_at,
                    uc.used_on_user_bingo_cell_id, uc.used_on_theme_id, uc.used_on_grid_id,
                    uc.granted_reason, uc.created_at, bt.valid_from AS main_edition_start
             FROM public.user_cards uc
             LEFT JOIN public.profiles p ON p.id = uc.user_id
             LEFT JOIN public.user_bingos ub ON ub.id = p.main_user_bingo_id
             LEFT JOIN public.bingo_templates bt ON bt.id = ub.template_id`,
            ({ main_edition_start, ...card }) => ({
                ...card,
                granted_reason: migrateGrantReason(
                    card.granted_reason as string | null,
                    // "YYYY-MM-DD" (DATE kept as text): parsed as UTC midnight.
                    main_edition_start ? new Date(main_edition_start as string) : null,
                ),
            }),
        ),
    );

    reports.push(
        await copy(
            source,
            target,
            "friendships",
            `SELECT id, requester_id, addressee_id, status, created_at, updated_at
             FROM public.friendships`,
        ),
    );
    return reports;
}
