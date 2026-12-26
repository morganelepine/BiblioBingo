function pad(n: number): string {
    return String(n).padStart(2, "0");
}

/** Parses a YYYY-MM-DD date column as a local-timezone Date at midnight —
 * `new Date(dateStr)` would parse it as UTC and can land on the wrong day
 * depending on the device's timezone. */
function parseIsoDate(dateStr: string): Date {
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Date(year, month - 1, day);
}

/** `date`'s calendar date in the device's local timezone, as YYYY-MM-DD. */
export function toLocalDateString(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today's calendar date in the device's local timezone, as YYYY-MM-DD. */
export function getLocalToday(): string {
    return toLocalDateString(new Date());
}

/** A month as YYYY-MM, `offset` months from the current one. */
export function getLocalMonth(offset = 0): string {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** "Décembre", from YYYY-MM. */
export function formatMonthName(month: string): string {
    const label = parseIsoDate(`${month}-01`).toLocaleDateString("fr-FR", {
        month: "long",
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Calendar days a reading took, both ends included: same day is 1. */
export function countReadingDays(startedAt: string, readAt: string): number {
    const start = parseIsoDate(toLocalDateString(new Date(startedAt)));
    const end = parseIsoDate(toLocalDateString(new Date(readAt)));
    return Math.max(
        1,
        Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1,
    );
}

/** Calendar year of the device's local date today. */
export function getCurrentYear(): number {
    return new Date().getFullYear();
}

/** The year a grid's edition starts in, or the current one if unknown. */
export function getEditionYear(validFrom?: string): number {
    return validFrom ? Number(validFrom.slice(0, 4)) : getCurrentYear();
}

/**
 * Whole calendar days between today and `dateStr` (YYYY-MM-DD), both in the
 * device's local timezone. 0 means `dateStr` is today, negative means it's
 * in the past.
 */
export function getDaysUntil(dateStr: string): number {
    const target = parseIsoDate(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** True once `dateStr` (YYYY-MM-DD) is strictly before today, local time. */
export function isPastDate(dateStr: string): boolean {
    return dateStr < getLocalToday();
}

/** True if a bingo/template with this `valid_until` date has expired. */
export function isBingoExpired(validUntil?: string): boolean {
    return !!validUntil && isPastDate(validUntil);
}

/**
 * Whole calendar days between `isoString` and today, both in the device's
 * local timezone. 0 means `isoString` is today.
 */
export function getDaysSince(isoString: string): number {
    const start = new Date(isoString);
    start.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((today.getTime() - start.getTime()) / 86_400_000);
}

/** `dateStr` (YYYY-MM-DD) formatted as `DD/MM` for compact display. */
export function formatShortDate(dateStr: string): string {
    const parts = dateStr.split("-");
    return `${parts[2]}/${parts[1]}`;
}

/** A Date, or an ISO date/timestamp string, formatted as "03/09/2026". */
export function formatNumericDate(input: Date | string): string {
    const date = typeof input === "string" ? new Date(input) : input;
    return date.toLocaleDateString("fr-FR");
}

/** A Date, or an ISO date/timestamp string, formatted as "3 septembre 2026". */
export function formatLongDate(input: Date | string): string {
    const date = typeof input === "string" ? new Date(input) : input;
    return date.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

/** Calendar year of an ISO date/timestamp string, or undefined if missing/invalid. */
export function getDateYear(dateStr?: string): number | undefined {
    if (!dateStr) return undefined;
    const year = new Date(dateStr).getFullYear();
    return Number.isNaN(year) ? undefined : year;
}

/** Calendar month (0-indexed, January = 0) of an ISO date/timestamp string,
 * or undefined if missing/invalid. */
export function getDateMonth(dateStr?: string): number | undefined {
    if (!dateStr) return undefined;
    const date = new Date(dateStr);
    return Number.isNaN(date.getTime()) ? undefined : date.getMonth();
}

/**
 * Date-picker bounds for logging a book onto a grid:
 * its own `[validFrom, validUntil]` window (YYYY-MM-DD each), capped at today
 */
export function getGridDateBounds(
    validFrom?: string,
    validUntil?: string,
): { minimumDate?: Date; maximumDate: Date } {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const endOfWindow = validUntil ? parseIsoDate(validUntil) : undefined;
    return {
        minimumDate: validFrom ? parseIsoDate(validFrom) : undefined,
        maximumDate: endOfWindow && endOfWindow < today ? endOfWindow : today,
    };
}

/**
 * True if `dateStr` (any ISO date/timestamp) falls within [from, until]
 * (both YYYY-MM-DD, inclusive), compared as local calendar dates.
 * Missing bounds don't restrict that side; a missing `dateStr` is always in range.
 */
export function isDateWithinRange(
    dateStr: string | undefined,
    from?: string,
    until?: string,
): boolean {
    if (!dateStr) return true;
    const localDate = toLocalDateString(new Date(dateStr));
    if (from && localDate < from) return false;
    if (until && localDate > until) return false;
    return true;
}

/** "moins d'1 min", "42 min", "5 h", "5 h 20". */
export function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    if (minutes < 1) return "moins d'1 min";
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (!hours) return `${rest} min`;
    return rest ? `${hours}h${pad(rest)}` : `${hours}h`;
}

/** A running clock: "12:03", "1:02:03". */
export function formatClock(ms: number): string {
    const total = Math.floor(ms / 1000);
    const hours = Math.floor(total / 3600);
    const clock = `${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
    return hours ? `${hours}:${clock}` : clock;
}
