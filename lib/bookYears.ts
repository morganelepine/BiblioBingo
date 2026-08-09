import { getDateYear } from "./date";

export type YearGroup<T> = { year: number; items: T[] };

/**
 * Splits `items` into the current year's entries
 * and one group per other year found among them, most recent first.
 */
export function splitByYear<T extends { read_at?: string }>(
    items: T[],
    currentYear: number,
): { current: T[]; pastYears: YearGroup<T>[] } {
    const current: T[] = [];
    const byYear = new Map<number, T[]>();

    for (const item of items) {
        const year = getDateYear(item.read_at) ?? currentYear;
        if (year === currentYear) {
            current.push(item);
            continue;
        }
        const group = byYear.get(year) ?? [];
        group.push(item);
        byYear.set(year, group);
    }

    const pastYears = [...byYear.entries()]
        .sort(([a], [b]) => b - a)
        .map(([year, yearItems]) => ({ year, items: yearItems }));

    return { current, pastYears };
}
