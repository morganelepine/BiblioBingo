import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useState, useEffect } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BingoCard } from "../../components/bingo/home/BingoCard";
import { ExpiredBingosSection } from "../../components/bingo/home/ExpiredBingosSection";
import { BookCard, BookCardItem } from "../../components/books/BookCard";
import { BadgesSection } from "../../components/profile/badges/BadgesSection";
import { BooksByCategoryChart } from "../../components/stats/BooksByCategoryChart";
import { BooksByMonthChart } from "../../components/stats/BooksByMonthChart";
import { RatingDistributionChart } from "../../components/stats/RatingDistributionChart";
import { StatsOverview } from "../../components/stats/StatsOverview";
import { TopAuthorHighlight } from "../../components/stats/TopAuthorHighlight";
import { TopAuthorsChart } from "../../components/stats/TopAuthorsChart";
import { TabSwitcher } from "../../components/ui/TabSwitcher";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import {
    assignBlockColorsByOrder,
    Colors,
    FontSize,
    FontWeight,
    FontFamily,
    Spacing,
    BorderRadius,
} from "../../constants/theme";
import { useFriendBadgesQuery } from "../../hooks/profile/useBadges";
import { useFriendBingosQuery } from "../../hooks/bingos/useBingos";
import { useFriendBooksQuery } from "../../hooks/books/useBooks";
import { useFriendProfileQuery } from "../../hooks/friends/useFriends";
import { useFriendUserBooksQuery } from "../../hooks/books/useUserBooks";
import { isBingoComplete } from "../../lib/bingo";
import { getCurrentYear, getDateYear, isBingoExpired } from "../../lib/date";
import {
    averageBookRating,
    countBooksByCategory,
    countBooksByMonth,
    countBooksByRating,
    countBooksInYear,
    findTopAuthors,
    normalizeReadBooks,
} from "../../lib/stats";
import { Bingo } from "../../types";

type Tab = "bingos" | "books" | "stats" | "badges";
type BooksSubTab = "read" | "ideas";

export default function FriendDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const navigation = useNavigation();

    const [activeTab, setActiveTab] = useState<Tab>("bingos");
    const [booksSubTab, setBooksSubTab] = useState<BooksSubTab>("read");
    const currentYear = getCurrentYear();
    const [selectedYear, setSelectedYear] = useState(currentYear);

    const {
        data: profile,
        isLoading: isProfileLoading,
        isError: isProfileError,
        refetch: refetchProfile,
    } = useFriendProfileQuery(id);

    useEffect(() => {
        navigation.setOptions({
            title: profile?.username ? `@${profile.username}` : "Ami·e",
        });
    }, [navigation, profile?.username]);

    const {
        data: bingos,
        isLoading: isBingosLoading,
        isError: isBingosError,
        refetch: refetchBingos,
    } = useFriendBingosQuery(id);
    const { data: books } = useFriendBooksQuery(id);
    const { data: readUserBooks } = useFriendUserBooksQuery(id);
    const { data: badges } = useFriendBadgesQuery(id);

    function handleCardPress(bingo: Bingo) {
        router.push(`/bingo/${bingo.id}?friendId=${id}`);
    }

    if (isProfileLoading || isBingosLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (isProfileError || isBingosError) {
        return (
            <ErrorState
                message="Oops... Une erreur est survenue lors du chargement de ce profil"
                onRetry={() => {
                    refetchProfile();
                    refetchBingos();
                }}
            />
        );
    }

    const ideaBooks = (readUserBooks ?? []).filter((b) => b.status === "idea");

    const combinedBooks: { key: string; item: BookCardItem }[] = [
        ...(books ?? []).map((b) => ({ key: b.user_bingo_cell_id, item: b })),
        ...(readUserBooks ?? [])
            .filter((b) => b.status === "read")
            .map((b) => ({ key: b.id, item: b })),
    ].sort((a, b) =>
        (b.item.read_at ?? "").localeCompare(a.item.read_at ?? ""),
    );

    const allFriendBingos = bingos ?? [];
    const activeBingos = allFriendBingos.filter(
        (b) => !isBingoExpired(b.valid_until),
    );
    const expiredBingos = allFriendBingos.filter((b) =>
        isBingoExpired(b.valid_until),
    );
    // allFriendBingos is oldest → newest (see useFriendBingosQuery), so
    // active and expired grids share one stable creation-order sequence.
    const accentByBingoId = assignBlockColorsByOrder(
        allFriendBingos.map((b) => b.id),
    );
    const completedBingoCount =
        bingos?.filter((b) => isBingoComplete(b)).length ?? 0;

    const readBooks = normalizeReadBooks(books, readUserBooks);
    const readYears = readBooks
        .map((b) => getDateYear(b.read_at))
        .filter((y): y is number => y !== undefined);
    const oldestReadYear = readYears.length
        ? Math.min(...readYears)
        : currentYear;
    const topAuthors = findTopAuthors(readBooks);

    return (
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <TabSwitcher
                    active={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                        { key: "bingos", label: "Bingos" },
                        { key: "books", label: "Bibli" },
                        { key: "stats", label: "Stats" },
                        { key: "badges", label: "Badges" },
                    ]}
                    style={{ marginBottom: Spacing.md }}
                />

                {activeTab === "bingos" && (
                    <>
                        <View style={styles.bingosView}>
                            {activeBingos.length === 0 ? (
                                <EmptyState message="Cette personne n'a pas encore de grille en cours" />
                            ) : (
                                activeBingos.map((bingo) => (
                                    <BingoCard
                                        key={bingo.id}
                                        bingo={bingo}
                                        onPress={handleCardPress}
                                        accent={
                                            accentByBingoId.get(bingo.id) ??
                                            Colors.blockMauve
                                        }
                                    />
                                ))
                            )}
                        </View>

                        <ExpiredBingosSection
                            bingos={expiredBingos}
                            onPress={handleCardPress}
                            accentByBingoId={accentByBingoId}
                        />
                    </>
                )}

                {activeTab === "books" && (
                    <>
                        <TabSwitcher
                            active={booksSubTab}
                            onChange={setBooksSubTab}
                            tabs={[
                                { key: "read", label: "Lus" },
                                { key: "ideas", label: "À lire" },
                            ]}
                            style={{ marginBottom: Spacing.md }}
                        />

                        {!!profile?.favorite_book_title &&
                            booksSubTab === "read" && (
                                <View style={styles.favoriteBookSection}>
                                    <View style={styles.favoriteEyebrow}>
                                        <Text
                                            style={styles.favoriteEyebrowText}
                                        >
                                            Coup de coeur
                                        </Text>
                                    </View>
                                    <Text style={styles.favoriteTitle}>
                                        {profile.favorite_book_title}
                                    </Text>
                                    {!!profile.favorite_book_author && (
                                        <Text style={styles.favoriteAuthor}>
                                            de {profile.favorite_book_author}
                                        </Text>
                                    )}
                                </View>
                            )}

                        {booksSubTab === "read" &&
                            (combinedBooks.length === 0 ? (
                                <EmptyState
                                    message={`${profile?.username} n'a pas encore enregistré de lecture`}
                                />
                            ) : (
                                combinedBooks.map(({ key, item }) => (
                                    <BookCard key={key} item={item} />
                                ))
                            ))}

                        {booksSubTab === "ideas" &&
                            (ideaBooks.length === 0 ? (
                                <EmptyState
                                    message={`${profile?.username} n'a pas encore ajouté d'idée de lecture`}
                                />
                            ) : (
                                ideaBooks.map((item) => (
                                    <BookCard key={item.id} item={item} />
                                ))
                            ))}
                    </>
                )}

                {activeTab === "stats" &&
                    (readBooks.length === 0 ? (
                        <EmptyState
                            message={`${profile?.username} n'a pas encore complété de cases de bingo`}
                        />
                    ) : (
                        <>
                            <StatsOverview
                                totalBookCount={readBooks.length}
                                yearBookCount={countBooksInYear(
                                    readBooks,
                                    currentYear,
                                )}
                                gridBookCount={books?.length ?? 0}
                                completedBingoCount={completedBingoCount}
                                averageRating={averageBookRating(readBooks)}
                                earnedBadgeCount={badges?.length ?? 0}
                            />

                            <BooksByMonthChart
                                year={selectedYear}
                                counts={countBooksByMonth(
                                    readBooks,
                                    selectedYear,
                                )}
                                onYearChange={setSelectedYear}
                                canGoToPreviousYear={
                                    selectedYear > oldestReadYear
                                }
                                canGoToNextYear={selectedYear < currentYear}
                            />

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
                    ))}

                {activeTab === "badges" && (
                    <BadgesSection earnedBadges={badges} />
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    scroll: { padding: Spacing.md, flexGrow: 1 },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    favoriteBookSection: {
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    favoriteEyebrow: {
        backgroundColor: "rgba(255,255,255,0.15)",
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.xs,
        paddingVertical: 3,
        alignSelf: "flex-start",
        marginBottom: Spacing.sm,
    },
    favoriteEyebrowText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.inverseInk,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
    favoriteTitle: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.inverseInk,
        letterSpacing: 0.4,
    },
    favoriteAuthor: {
        fontSize: FontSize.bodyXs,
        color: Colors.inverseInk,
    },
    bingosView: { gap: Spacing.xxs, flexGrow: 1 },
});
