import type { Db } from "../db/prisma.js";

type YearRow = {
    month: number;
    seconds: number;
    sessions: number;
    pages: number;
    paged_seconds: number;
};

const pagesPerHour = (pages: number, seconds: number) =>
    seconds > 0 ? Math.round((pages * 3600) / seconds) : null;

// The timed readings started during `year`, month by month (UTC, as the other yearly stats).
// The speed leaves out sessions without a page turned (audiobooks, a page left as it was),
// which would only drag it down.
export async function getReadingSessionStats(db: Db, userId: string, year: number) {
    const from = new Date(Date.UTC(year, 0, 1));
    const to = new Date(Date.UTC(year + 1, 0, 1));
    const rows = await db.$queryRaw<YearRow[]>`
        SELECT extract(month FROM started_at AT TIME ZONE 'UTC')::int AS month,
               sum(duration_seconds)::int AS seconds,
               count(*)::int AS sessions,
               sum(pages)::int AS pages,
               coalesce(sum(duration_seconds) FILTER (WHERE pages > 0), 0)::int AS paged_seconds
        FROM reading_sessions
        WHERE user_id = ${userId}::uuid AND started_at >= ${from} AND started_at < ${to}
        GROUP BY 1`;

    const secondsByMonth = Array<number>(12).fill(0);
    let seconds = 0;
    let sessions = 0;
    let pages = 0;
    let pagedSeconds = 0;
    for (const row of rows) {
        secondsByMonth[row.month - 1] = row.seconds;
        seconds += row.seconds;
        sessions += row.sessions;
        pages += row.pages;
        pagedSeconds += row.paged_seconds;
    }
    return {
        total_seconds: seconds,
        session_count: sessions,
        pages,
        pages_per_hour: pagesPerHour(pages, pagedSeconds),
        average_session_seconds: sessions ? Math.round(seconds / sessions) : null,
        seconds_by_month: secondsByMonth,
    };
}

// The reader's timed readings of a work, every edition; null when never timed.
export async function getWorkReadingTime(db: Db, userId: string, workId: string) {
    const [row] = await db.$queryRaw<{ seconds: number; sessions: number }[]>`
        SELECT coalesce(sum(s.duration_seconds), 0)::int AS seconds,
               count(*)::int AS sessions
        FROM reading_sessions s
        JOIN books e ON e.id = s.book_id
        WHERE s.user_id = ${userId}::uuid AND e.work_id = ${workId}::uuid`;
    return row?.sessions ? row : null;
}
