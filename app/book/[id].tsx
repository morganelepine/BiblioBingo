import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { CommunityEcho } from "../../components/books/work/CommunityEcho";
import { MyFootprint } from "../../components/books/work/MyFootprint";
import { WorkHero } from "../../components/books/work/WorkHero";
import { WorkShelf } from "../../components/books/work/WorkShelf";
import { WorkSummary } from "../../components/books/work/WorkSummary";
import { ErrorState } from "../../components/ui/ErrorState";
import { Colors, Spacing } from "../../constants/theme";
import { useBookPage } from "../../hooks/books/useBookCatalogue";

export default function BookScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data: page, isLoading, isError, refetch } = useBookPage(id ?? "");

    if (isLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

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

    return (
        <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.content}
        >
            <WorkHero
                title={page.title}
                authors={page.authors.map((author) => author.name)}
                coverUrl={edition?.cover_url ?? null}
                hasRead={hasRead}
            />
            <WorkSummary description={page.description} />
            <MyFootprint
                book_id={page.book_id}
                onChanged={refetch}
                my_cells={page.my_cells}
                my_user_books={page.my_user_books}
            />
            <CommunityEcho community={page.community} />
            <WorkShelf
                editions={page.editions}
                genres={page.genres}
                canPickEdition={readings.length > 0}
                edition={edition}
            />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Colors.canvas },
    content: {
        padding: Spacing.md,
        paddingBottom: Spacing.xxl,
    },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.canvas,
    },
});
