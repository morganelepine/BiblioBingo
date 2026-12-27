import { HttpError } from "./httpError.js";

export const DAY_MS = 24 * 60 * 60 * 1000;

// `day` is the client's local date, as YYYY-MM-DD, read as midnight UTC.
export function parseDay(day: string): Date {
    return new Date(`${day}T00:00:00.000Z`);
}

// Every time zone's "today" is within a day of UTC's: anything further is a
// backfill or a wrong clock.
export function assertCurrentDay(day: Date, now = new Date()): void {
    if (Math.abs(day.getTime() - utcToday(now)) > DAY_MS) {
        throw new HttpError(400, "Day out of range");
    }
}

const utcToday = (now: Date) =>
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

// A day before the reader's today is at the latest UTC's today.
export function assertPastDay(day: Date, now = new Date()): void {
    if (day.getTime() > utcToday(now)) {
        throw new HttpError(400, "Day out of range");
    }
}
