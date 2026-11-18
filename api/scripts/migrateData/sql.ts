import type { ClientBase } from "pg";

export type Row = Record<string, unknown>;

// Table and column names come from this script, never from data: still
// checked, since they're spliced into the SQL text.
function quote(identifier: string): string {
    if (!/^[a-z_][a-z0-9_]*$/.test(identifier)) {
        throw new Error(`Unexpected SQL identifier: ${identifier}`);
    }
    return `"${identifier}"`;
}

// INSERT … ON CONFLICT DO UPDATE: a rerun brings the row back in line with
// the source instead of failing or duplicating it. Never deletes anything.
export function buildUpsert(
    table: string,
    rows: Row[],
    key: string[] = ["id"],
): { text: string; values: unknown[] } {
    const columns = Object.keys(rows[0] ?? {});
    if (columns.length === 0) throw new Error(`No columns for ${table}`);

    const values: unknown[] = [];
    const tuples = rows.map((row) => {
        const rowColumns = Object.keys(row);
        if (
            rowColumns.length !== columns.length ||
            rowColumns.some((column) => !columns.includes(column))
        ) {
            throw new Error(`Rows for ${table} don't share the same columns`);
        }
        const placeholders = columns.map((column) => {
            values.push(row[column]);
            return `$${values.length}`;
        });
        return `(${placeholders.join(", ")})`;
    });

    const updates = columns
        .filter((column) => !key.includes(column))
        .map((column) => `${quote(column)} = EXCLUDED.${quote(column)}`);
    const onConflict = updates.length
        ? `DO UPDATE SET ${updates.join(", ")}`
        : "DO NOTHING";

    return {
        text:
            `INSERT INTO ${quote(table)} (${columns.map(quote).join(", ")}) ` +
            `VALUES ${tuples.join(", ")} ` +
            `ON CONFLICT (${key.map(quote).join(", ")}) ${onConflict}`,
        values,
    };
}

// Postgres accepts at most 65 535 parameters per statement.
const MAX_PARAMETERS = 60_000;

export async function upsertAll(
    client: ClientBase,
    table: string,
    rows: Row[],
    key?: string[],
): Promise<void> {
    if (rows.length === 0) return;
    const perBatch = Math.floor(MAX_PARAMETERS / Object.keys(rows[0]!).length);
    const batches: Array<{ text: string; values: unknown[] }> = [];
    for (let start = 0; start < rows.length; start += perBatch) {
        batches.push(
            buildUpsert(table, rows.slice(start, start + perBatch), key),
        );
    }
    for (const { text, values } of batches) {
        await client.query(text, values);
    }
}

function qualify(table: string): string {
    return table.split(".").map(quote).join(".");
}

// Every count in one query: a pg client runs one query at a time, so
// parallel calls would only queue up (and are deprecated from pg 9).
export async function countRows(
    client: ClientBase,
    tables: string[],
): Promise<Record<string, number>> {
    if (tables.length === 0) return {};
    const columns = tables.map(
        (table, i) => `(SELECT count(*) FROM ${qualify(table)}) AS "c${i}"`,
    );
    const { rows } = await client.query<Record<string, string>>(
        `SELECT ${columns.join(", ")}`,
    );
    return Object.fromEntries(
        tables.map((table, i) => [table, Number(rows[0]![`c${i}`])]),
    );
}

// Reads with `select` on the source, upserts into `table` on the target.
export async function copyTable(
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
