import { Fragment, useState } from "react";
import { BooksByCategoryChart } from "./BooksByCategoryChart";
import { BooksByMonthChart } from "./BooksByMonthChart";
import { RatingDistributionChart } from "./RatingDistributionChart";
import { ReadingMonthCalendar } from "./ReadingMonthCalendar";
import { ReadingTimeStats } from "./ReadingTimeStats";
import { StatsOverview } from "./StatsOverview";
import { TopAuthorHighlight } from "./TopAuthorHighlight";
import { TopAuthorsChart } from "./TopAuthorsChart";
import { TopGenresChart } from "./TopGenresChart";
import { YearPills } from "./YearPills";
import { EmptyState } from "../ui/EmptyState";
import { getCurrentYear } from "../../lib/date";
import {
    averageBookPages,
    averageBookRating,
    countBingosCompletedInYear,
    countBooksByCategory,
    countBooksByMonth,
    countBooksByRating,
    countEarnedInYear,
    findTopAuthors,
    normalizeReadBooks,
    readInYear,
    statsYears,
    uniqueBooks,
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

    // Per year, like the genres: a book reread another year counts again.
    const readBooks = uniqueBooks(readInYear(allReadBooks, year));
    const gridBooks = readInYear(books, year);
    const topAuthors = findTopAuthors(readBooks);
    const hasRead = readBooks.length > 0;

    return (
        <>
            <YearPills years={years} selected={year} onSelect={setYear} />

            <StatsOverview
                bookCount={readBooks.length}
                averagePages={averageBookPages(readBooks)}
                gridBookCount={uniqueBooks(gridBooks).length}
                completedBingoCount={countBingosCompletedInYear(bingos, year)}
                averageRating={averageBookRating(readBooks)}
                earnedBadgeCount={countEarnedInYear(badges, year)}
            />

            {hasRead ? (
                <BooksByMonthChart counts={countBooksByMonth(readBooks)} />
            ) : (
                <EmptyState message={emptyMessage(year)} />
            )}

            {/* Keyed by year: each block starts over (month shown, "voir plus"). */}
            <Fragment key={year}>
                {/* Pages are logged before a book is finished. */}
                {!friendId && (
                    <>
                        <ReadingMonthCalendar year={year} />
                        <ReadingTimeStats year={year} />
                    </>
                )}

                {hasRead && (
                    <>
                        <TopGenresChart year={year} friendId={friendId} />
                        {topAuthors.length === 1 && (
                            <TopAuthorHighlight
                                author={topAuthors[0].author}
                                count={topAuthors[0].count}
                            />
                        )}
                        {topAuthors.length > 1 && (
                            <TopAuthorsChart authors={topAuthors} />
                        )}
                        <BooksByCategoryChart
                            categories={countBooksByCategory(gridBooks)}
                        />
                        <RatingDistributionChart
                            ratings={countBooksByRating(readBooks)}
                        />
                    </>
                )}
            </Fragment>
        </>
    );
}
