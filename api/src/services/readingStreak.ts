import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";

const DAY_MS = 24 * 60 * 60 * 1000;
// The longest streak looked back on: enough for a year of daily reading.
const LOOKBACK_DAYS = 400;

// `day` is the client's local date, as YYYY-MM-DD, read as midnight UTC.
export function parseDay(day: string): Date {
    return new Date(`${day}T00:00:00.000Z`);
}

// Every time zone's "today" is within a day of UTC's: anything further is a
// backfill or a wrong clock.
export function assertCurrentDay(day: Date, now = new Date()): void {
    const utcToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    if (Math.abs(day.getTime() - utcToday) > DAY_MS) {
        throw new HttpError(400, "Day out of range");
    }
}

// `days` newest first, no later than today; `best` is over those days only.
// The current streak is still alive when the reader
// hasn't checked in yet today but did yesterday.
export function computeStreak(days: Date[], today: Date) {
    const times = days.map((day) => day.getTime());
    let best = 0;
    let run = 0;
    let previous: number | undefined;
    for (const time of times) {
        run = previous !== undefined && previous - time === DAY_MS ? run + 1 : 1;
        best = Math.max(best, run);
        previous = time;
    }

    const readToday = times[0] === today.getTime();
    let current = 0;
    let expected = readToday ? today.getTime() : today.getTime() - DAY_MS;
    for (const time of times) {
        if (time !== expected) break;
        current++;
        expected -= DAY_MS;
    }
    return { current, best, read_today: readToday };
}

export async function getReadingStreak(db: Db, userId: string, today: Date) {
    const rows = await db.readingDay.findMany({
        where: {
            user_id: userId,
            day: {
                gte: new Date(today.getTime() - LOOKBACK_DAYS * DAY_MS),
                lte: today,
            },
        },
        orderBy: { day: "desc" },
        select: { day: true },
    });
    return computeStreak(
        rows.map((row) => row.day),
        today,
    );
}

export async function checkIn(db: Db, userId: string, day: Date) {
    await db.readingDay.upsert({
        where: { user_id_day: { user_id: userId, day } },
        create: { user_id: userId, day },
        update: {},
    });
    return getReadingStreak(db, userId, day);
}

// Pages read today count as a check-in too.
export async function logPages(
    tx: Prisma.TransactionClient,
    userId: string,
    day: Date,
    pages: number,
    book: { book_title: string; cover_url: string | null },
) {
    await tx.readingDay.upsert({
        where: { user_id_day: { user_id: userId, day } },
        create: { user_id: userId, day, pages, ...book },
        update: { pages: { increment: pages }, ...book },
    });
}

// `month` is YYYY-MM; days without a check-in are left out.
export async function getReadingMonth(db: Db, userId: string, month: string) {
    const first = parseDay(`${month}-01`);
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const days = await db.readingDay.findMany({
        where: { user_id: userId, day: { gte: first, lt: next } },
        orderBy: { day: "asc" },
        select: { day: true, pages: true, book_title: true, cover_url: true },
    });
    const pages = days.reduce((sum, day) => sum + day.pages, 0);
    return { days, pages };
}

export async function undoCheckIn(db: Db, userId: string, day: Date) {
    await db.readingDay.deleteMany({ where: { user_id: userId, day } });
    return getReadingStreak(db, userId, day);
}
