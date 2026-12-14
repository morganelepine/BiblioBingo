import { HttpError } from "./httpError.js";

export const DAY_MS = 24 * 60 * 60 * 1000;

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
