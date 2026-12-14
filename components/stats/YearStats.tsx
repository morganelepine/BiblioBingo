import { useState } from "react";
import { BooksByCategoryChart } from "./BooksByCategoryChart";
import { BooksByMonthChart } from "./BooksByMonthChart";
import { RatingDistributionChart } from "./RatingDistributionChart";
import { ReadingMonthCalendar } from "./ReadingMonthCalendar";
import { StatsOverview } from "./StatsOverview";
import { TopAuthorHighlight } from "./TopAuthorHighlight";
import { TopAuthorsChart } from "./TopAuthorsChart";
import { TopGenresChart } from "./TopGenresChart";
import { YearPills } from "./YearPills";
import { EmptyState } from "../ui/EmptyState";
import { getCurrentYear, getDateYear } from "../../lib/date";
import {
    averageBookRating,
    countBingosCompletedInYear,
    countBooksByCategory,
    countBooksByMonth,
    countBooksByRating,
    countPages,
    findTopAuthors,
    normalizeReadBooks,
    readInYear,
    statsYears,
} from "../../lib/stats";
import type { Bingo, BookEntry, UserBadge, UserBook } from "../../types";

type Props = {
    books: BookEntry[] | undefined;
    userBooks: UserBook[] | undefined;
    bingos: Bingo[];
    badges: UserBadge[] | undefined;
    emptyMessage: (year: number) => string;
    /** A friend's stats; without it, mine, which add the page log. */
    friendId?: string;
};

/** Every stat for one year, picked with pills once there are several. */
export function YearStats({
    books,
    userBooks,
    bingos,
    badges,
    emptyMessage,
    friendId,
}: Readonly<Props>) {
    const allReadBooks = normalizeReadBooks(books, userBooks);
    const years = statsYears(allReadBooks);
    const [year, setYear] = useState(getCurrentYear);

    const readBooks = readInYear(allReadBooks, year);
    const gridBooks = readInYear(books, year);
    const topAuthors = findTopAuthors(readBooks);
    const hasRead = readBooks.length > 0;

    return (
        <>
            <YearPills years={years} selected={year} onSelect={setYear} />

            <StatsOverview
                yearBookCount={readBooks.length}
                yearPageCount={countPages(readBooks)}
                gridBookCount={gridBooks.length}
                completedBingoCount={countBingosCompletedInYear(bingos, year)}
                averageRating={averageBookRating(readBooks)}
                earnedBadgeCount={
                    badges?.filter((b) => getDateYear(b.earned_at) === year)
                        .length ?? 0
                }
            />

            {hasRead ? (
                <BooksByMonthChart
                    year={year}
                    counts={countBooksByMonth(readBooks, year)}
                />
            ) : (
                <EmptyState message={emptyMessage(year)} />
            )}

            {/* Pages are logged before a book is finished. */}
            {!friendId && (
                <ReadingMonthCalendar key={`calendar-${year}`} year={year} />
            )}

            {hasRead && (
                <>
                    <BooksByCategoryChart
                        categories={countBooksByCategory(gridBooks)}
                    />
                    <RatingDistributionChart
                        ratings={countBooksByRating(readBooks)}
                    />
                    <TopGenresChart
                        key={`genres-${year}`}
                        year={year}
                        friendId={friendId}
                    />
                    {topAuthors.length === 1 && (
                        <TopAuthorHighlight
                            author={topAuthors[0].author}
                            count={topAuthors[0].count}
                        />
                    )}
                    {topAuthors.length > 1 && (
                        <TopAuthorsChart
                            key={`authors-${year}`}
                            authors={topAuthors}
                        />
                    )}
                </>
            )}
        </>
    );
}
