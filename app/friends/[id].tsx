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
import { ProfileStats } from "../../components/profile/ProfileStats";
import { BadgesSection } from "../../components/profile/badges/BadgesSection";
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
import { isBingoExpired } from "../../lib/date";
import { Bingo } from "../../types";

type Tab = "bingos" | "books" | "badges";
type BooksSubTab = "read" | "ideas";

export default function FriendDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const navigation = useNavigation();

    const [activeTab, setActiveTab] = useState<Tab>("bingos");
    const [booksSubTab, setBooksSubTab] = useState<BooksSubTab>("read");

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
    const inProgressBingoCount = activeBingos.filter(
        (b) => !isBingoComplete(b),
    ).length;

    return (
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <ProfileStats
                    completedBingoCount={completedBingoCount}
                    bingoCount={inProgressBingoCount}
                    bookCount={combinedBooks.length}
                    badgeCount={badges?.length ?? 0}
                />

                <TabSwitcher
                    active={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                        { key: "bingos", label: "Bingos" },
                        { key: "books", label: "Lectures" },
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
