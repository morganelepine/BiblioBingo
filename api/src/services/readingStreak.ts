import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { DAY_MS, parseDay } from "../lib/day.js";
import { HttpError } from "../lib/httpError.js";
// The longest streak looked back on: enough for a year of daily reading.
const LOOKBACK_DAYS = 400;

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

// Days added later don't count: the streak can't be caught up afterwards.
export async function getReadingStreak(db: Db, userId: string, today: Date) {
    const rows = await db.readingDay.findMany({
        where: {
            user_id: userId,
            added_later: false,
            day: {
                gte: new Date(today.getTime() - LOOKBACK_DAYS * DAY_MS),
                lte: today,
            },
        },
        distinct: ["day"],
        orderBy: { day: "desc" },
        select: { day: true },
    });
    return computeStreak(
        rows.map((row) => row.day),
        today,
    );
}

// A bare check-in, unless the day already has a book.
export async function checkIn(db: Db, userId: string, day: Date) {
    const logged = await db.readingDay.findFirst({
        where: { user_id: userId, day },
        select: { id: true },
    });
    if (!logged) {
        // Two taps at once: the bare check-in's unique index keeps one.
        await db.readingDay.createMany({
            data: { user_id: userId, day },
            skipDuplicates: true,
        });
    }
    return getReadingStreak(db, userId, day);
}

// Pages read today count as a check-in too: a bare one becomes this book's row.
export async function logPages(
    tx: Prisma.TransactionClient,
    userId: string,
    day: Date,
    pages: number,
    book: { book_title: string; cover_url: string | null },
) {
    const bare = await tx.readingDay.findFirst({
        where: { user_id: userId, day, book_title: null },
        select: { id: true },
    });
    if (bare) {
        await tx.readingDay.update({
            where: { id: bare.id },
            data: { pages: { increment: pages }, ...book },
        });
        return;
    }
    await tx.readingDay.upsert({
        where: {
            user_id_day_book_title: {
                user_id: userId,
                day,
                book_title: book.book_title,
            },
        },
        create: { user_id: userId, day, pages, ...book },
        update: { pages: { increment: pages }, cover_url: book.cover_url },
    });
}

export type LateDay = {
    pages: number;
    book_title: string | null;
    cover_url: string | null;
};

// A forgotten day, logged afterwards: only on a day without any reading.
export async function addLateDay(db: Db, userId: string, day: Date, entry: LateDay) {
    return db.$transaction(async (tx) => {
        const logged = await tx.readingDay.findFirst({
            where: { user_id: userId, day },
            select: { id: true },
        });
        if (logged) throw new HttpError(409, "Day already logged");
        await tx.readingDay.create({
            data: { user_id: userId, day, ...entry, added_later: true },
        });
    });
}

// Only what was added later: a day read for real stays.
export async function removeLateDay(db: Db, userId: string, day: Date) {
    await db.readingDay.deleteMany({
        where: { user_id: userId, day, added_later: true },
    });
}

type MonthRow = {
    day: Date;
    pages: number;
    book_title: string | null;
    cover_url: string | null;
    added_later: boolean;
};

// One entry per day: its pages summed, each book's share, and the last book
// noted for the cover.
function groupByDay(rows: MonthRow[]) {
    const days = new Map<
        number,
        {
            day: Date;
            pages: number;
            book_title: string | null;
            cover_url: string | null;
            books: { book_title: string; pages: number }[];
            added_later: boolean;
        }
    >();
    for (const row of rows) {
        const key = row.day.getTime();
        const entry = days.get(key) ?? {
            day: row.day,
            pages: 0,
            book_title: null,
            cover_url: null,
            books: [],
            added_later: true,
        };
        entry.pages += row.pages;
        entry.added_later &&= row.added_later;
        if (row.book_title) {
            entry.book_title = row.book_title;
            entry.cover_url = row.cover_url;
            entry.books.push({ book_title: row.book_title, pages: row.pages });
        }
        days.set(key, entry);
    }
    return [...days.values()];
}

// `month` is YYYY-MM; days without a check-in are left out.
export async function getReadingMonth(db: Db, userId: string, month: string) {
    const first = parseDay(`${month}-01`);
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const rows = await db.readingDay.findMany({
        where: { user_id: userId, day: { gte: first, lt: next } },
        orderBy: [{ day: "asc" }, { created_at: "asc" }],
        select: {
            day: true,
            pages: true,
            book_title: true,
            cover_url: true,
            added_later: true,
        },
    });
    const days = groupByDay(rows);
    const pages = days.reduce((sum, day) => sum + day.pages, 0);
    return { days, pages };
}

export async function undoCheckIn(db: Db, userId: string, day: Date) {
    await db.readingDay.deleteMany({ where: { user_id: userId, day } });
    return getReadingStreak(db, userId, day);
}
