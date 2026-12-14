import type { Db } from "../db/prisma.js";

export type GenreCount = { code: string; label: string; count: number };

// The genres of the catalogue books the reader finished during `year` (grid cells and read
// library books), most read first. A work counts once per genre, however many times or editions
// it was logged; books typed outside the catalogue have none. An undated reading counts in the
// current year, as in the app.
export function getReadGenres(db: Db, userId: string, year: number) {
    const from = new Date(Date.UTC(year, 0, 1));
    const to = new Date(Date.UTC(year + 1, 0, 1));
    return db.$queryRaw<GenreCount[]>`
        WITH works_read AS (
            SELECT e.work_id
            FROM user_bingo_cells c
            JOIN user_bingos b ON b.id = c.user_bingo_id
            JOIN books e ON e.id = c.book_id
            WHERE b.user_id = ${userId}::uuid AND c.completed
              AND coalesce(c.read_at, now()) >= ${from}
              AND coalesce(c.read_at, now()) < ${to}
            UNION
            SELECT e.work_id
            FROM user_books u
            JOIN books e ON e.id = u.book_id
            WHERE u.user_id = ${userId}::uuid AND u.status = 'read'
              AND coalesce(u.read_at, now()) >= ${from}
              AND coalesce(u.read_at, now()) < ${to}
        )
        SELECT g.code, g.label, count(*)::int AS count
        FROM works_read r
        JOIN work_genres wg ON wg.work_id = r.work_id
        JOIN genres g ON g.id = wg.genre_id
        GROUP BY g.id
        ORDER BY count DESC, g.position`;
}
