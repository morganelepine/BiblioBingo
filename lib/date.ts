function pad(n: number): string {
    return String(n).padStart(2, "0");
}

/** Today's calendar date in the device's local timezone, as YYYY-MM-DD. */
export function getLocalToday(): string {
    const now = new Date();
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Whole calendar days between today and `dateStr` (YYYY-MM-DD), both in the
 * device's local timezone. 0 means `dateStr` is today, negative means it's
 * in the past.
 */
export function getDaysUntil(dateStr: string): number {
    const [year, month, day] = dateStr.split("-").map(Number);
    const target = new Date(year, month - 1, day);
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
