import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { YearStats } from "../../components/stats/YearStats";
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
    const booksQuery = useBooksQuery();
    const userBooksQuery = useUserBooksQuery();
    const bingosQuery = useBingosQuery();
    const { data: badges } = useBadgesQuery();

    const isLoading =
        booksQuery.isLoading ||
        userBooksQuery.isLoading ||
        bingosQuery.isLoading;
    const isError =
        booksQuery.isLoadingError ||
        userBooksQuery.isLoadingError ||
        bingosQuery.isLoadingError;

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

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                <PageHero
                    color={Colors.blockOrange}
                    eyebrow="BiblioBingo"
                    title="Mes stats"
                />

                <YearStats
                    books={booksQuery.data}
                    userBooks={userBooksQuery.data}
                    bingos={bingosQuery.data ?? []}
                    badges={badges}
                    emptyMessage={(year) =>
                        `Termine un livre en ${year} pour retrouver tes statistiques !`
                    }
                />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    container: { padding: Spacing.md },
});
