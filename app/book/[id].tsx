import { useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { CommunityEcho } from "../../components/books/work/CommunityEcho";
import { MyFootprint } from "../../components/books/work/MyFootprint";
import { WorkHero } from "../../components/books/work/WorkHero";
import { WorkShelf } from "../../components/books/work/WorkShelf";
import { WorkSummary } from "../../components/books/work/WorkSummary";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { Screen } from "../../components/ui/Screen";
import { Spacing } from "../../constants/theme";
import { useBookPage } from "../../hooks/books/useBookCatalogue";

export default function BookScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data: page, isLoading, isError, refetch } = useBookPage(id ?? "");

    if (isLoading) return <LoadingIndicator />;

    if (isError || !page) {
        return (
            <ErrorState
                message="Oops... Impossible d'ouvrir la fiche de ce livre"
                onRetry={refetch}
            />
        );
    }

    const readings = [...page.my_cells, ...page.my_user_books];
    // The edition the caller read, else the one they came from.
    const editionId = readings[0]?.book_id ?? page.book_id;
    const edition =
        page.editions.find((e) => e.id === editionId) ?? page.editions[0];
    const hasRead =
        page.my_cells.length > 0 ||
        page.my_user_books.some((userBook) => userBook.status === "read");
    // A reread in progress shows as in progress.
    const isReading = page.my_user_books.some(
        (userBook) => userBook.status === "reading",
    );

    return (
        <Screen edges={[]}>
            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <WorkHero
                    title={page.title}
                    authors={page.authors.map((author) => author.name)}
                    coverUrl={edition?.cover_url ?? null}
                    status={heroStatus(isReading, hasRead)}
                />
                <WorkSummary description={page.description} />
                <MyFootprint
                    book_id={page.book_id}
                    my_cells={page.my_cells}
                    my_user_books={page.my_user_books}
                    my_reading_time={page.my_reading_time}
                />
                <CommunityEcho community={page.community} />
                <WorkShelf
                    editions={page.editions}
                    genres={page.genres}
                    canPickEdition={readings.length > 0}
                    edition={edition}
                />
            </ScrollView>
        </Screen>
    );
}

function heroStatus(isReading: boolean, hasRead: boolean) {
    if (isReading) return "reading";
    return hasRead ? "read" : null;
}

const styles = StyleSheet.create({
    content: {
        padding: Spacing.md,
        paddingBottom: Spacing.xxl,
    },
});
