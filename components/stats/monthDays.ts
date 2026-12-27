import { pagesRead, plural } from "../../lib/plural";

/** One day of the month shown in the stats, for the calendar and the chart. */
export type MonthDay = {
    /** YYYY-MM-DD. */
    key: string;
    dayNumber: number;
    /** "3 décembre". */
    label: string;
    /** Undefined on days without a check-in. */
    pages: number | undefined;
    /** The last book noted that day, if any. */
    bookTitle: string | null;
    coverUrl: string | null;
    /** Each book's share, when there are several. */
    books: { book_title: string; pages: number }[];
    /** Logged afterwards: not in the streak. */
    addedLater: boolean;
    isToday: boolean;
    isFuture: boolean;
};

export type MonthDaysViewProps = {
    days: MonthDay[];
    selected: number | null;
    onSelect: (dayNumber: number) => void;
};

// What a day's tap reveals: its pages, a check-in without any, or nothing.
export function dayText({ pages, bookTitle, books }: MonthDay) {
    if (pages === undefined) return "pas de lecture enregistrée";
    const read = pages === 0 ? "lu, sans page notée" : pagesRead(pages);
    const detail =
        books.length > 1
            ? books
                  .map((b) => `${b.book_title} (${plural(b.pages, "page")})`)
                  .join(" ~ ")
            : bookTitle;
    return detail ? `${read} \n ${detail}` : read;
}
