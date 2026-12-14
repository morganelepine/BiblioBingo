import { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BooksByCategoryChart } from "../../components/stats/BooksByCategoryChart";
import { BooksByMonthChart } from "../../components/stats/BooksByMonthChart";
import { RatingDistributionChart } from "../../components/stats/RatingDistributionChart";
import { ReadingMonthCalendar } from "../../components/stats/ReadingMonthCalendar";
import { StatsOverview } from "../../components/stats/StatsOverview";
import { TopAuthorHighlight } from "../../components/stats/TopAuthorHighlight";
import { TopAuthorsChart } from "../../components/stats/TopAuthorsChart";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { GuestGate } from "../../components/ui/GuestGate";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { PageHero } from "../../components/ui/PageHero";
import { Colors, Spacing } from "../../constants/theme";
import { useAuth } from "../../hooks/useAuth";
import { useBingosQuery } from "../../hooks/bingos/useBingos";
import { useBooksQuery } from "../../hooks/books/useBooks";
import { useUserBooksQuery } from "../../hooks/books/useUserBooks";
import { useBadgesQuery } from "../../hooks/profile/useBadges";
import { isBingoComplete } from "../../lib/bingo";
import { getCurrentYear, getDateYear } from "../../lib/date";
import {
    averageBookRating,
    countBooksByCategory,
    countBooksByMonth,
    countBooksByRating,
    countBooksInYear,
    countPagesInYear,
    findTopAuthors,
    normalizeReadBooks,
} from "../../lib/stats";

export default function statsScreen() {
    const { session, loading: authLoading } = useAuth();

    if (authLoading) {
        return <LoadingIndicator />;
    }

    if (!session) {
        return (
            <GuestGate
                color={Colors.blockOrange}
                title="Mes stats"
                message="Connecte-toi pour voir tes statistiques de lecture."
            />
        );
    }

    return <StatsScreenContent />;
}

function StatsScreenContent() {
    const currentYear = getCurrentYear();
    const [selectedYear, setSelectedYear] = useState(currentYear);

    const booksQuery = useBooksQuery();
    const userBooksQuery = useUserBooksQuery();
    const bingosQuery = useBingosQuery();
    const { data: badges } = useBadgesQuery();

    const isLoading =
        booksQuery.isLoading ||
        userBooksQuery.isLoading ||
        bingosQuery.isLoading;
    const isError =
        booksQuery.isError || userBooksQuery.isError || bingosQuery.isError;

    if (isLoading) {
        return <LoadingIndicator />;
    }

    if (isError) {
        return (
            <ErrorState
                message="Oops... Une erreur est survenue lors du chargement de tes stats"
                onRetry={() => {
                    booksQuery.refetch();
                    userBooksQuery.refetch();
                    bingosQuery.refetch();
                }}
            />
        );
    }

    const books = booksQuery.data;
    const userBooks = userBooksQuery.data;
    const bingos = bingosQuery.data ?? [];

    const readBooks = normalizeReadBooks(books, userBooks);
    const readYears = readBooks
        .map((b) => getDateYear(b.read_at))
        .filter((y): y is number => y !== undefined);
    const oldestReadYear = readYears.length
        ? Math.min(...readYears)
        : currentYear;
    const topAuthors = findTopAuthors(readBooks);

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <ScrollView contentContainerStyle={styles.container}>
                <PageHero
                    color={Colors.blockOrange}
                    eyebrow="BiblioBingo"
                    title="Mes stats"
                />

                <StatsOverview
                    yearBookCount={countBooksInYear(readBooks, currentYear)}
                    yearPageCount={countPagesInYear(readBooks, currentYear)}
                    gridBookCount={books?.length ?? 0}
                    completedBingoCount={
                        bingos.filter((b) => isBingoComplete(b)).length
                    }
                    averageRating={averageBookRating(readBooks)}
                    earnedBadgeCount={badges?.length ?? 0}
                />

                {readBooks.length === 0 ? (
                    <EmptyState message="Complète des cases de bingo pour retrouver tes statistiques !" />
                ) : (
                    <>
                        <BooksByMonthChart
                            year={selectedYear}
                            counts={countBooksByMonth(readBooks, selectedYear)}
                            onYearChange={setSelectedYear}
                            canGoToPreviousYear={selectedYear > oldestReadYear}
                            canGoToNextYear={selectedYear < currentYear}
                        />

                        <ReadingMonthCalendar />

                        <BooksByCategoryChart
                            categories={countBooksByCategory(books)}
                        />

                        <RatingDistributionChart
                            ratings={countBooksByRating(readBooks)}
                        />

                        {topAuthors.length === 1 && (
                            <TopAuthorHighlight
                                author={topAuthors[0].author}
                                count={topAuthors[0].count}
                            />
                        )}

                        {topAuthors.length > 1 && (
                            <TopAuthorsChart authors={topAuthors} />
                        )}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    container: { padding: Spacing.md },
});
