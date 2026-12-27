import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { BingoCardGrid } from "../../components/bingo/home/BingoCardGrid";
import { ExpiredBingosSection } from "../../components/bingo/home/ExpiredBingosSection";
import { FriendLibrary } from "../../components/friends/FriendLibrary";
import { BadgesSection } from "../../components/profile/badges/BadgesSection";
import { YearStats } from "../../components/stats/YearStats";
import { TabSwitcher } from "../../components/ui/TabSwitcher";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { PageHero } from "../../components/ui/PageHero";
import { Screen } from "../../components/ui/Screen";
import { assignBlockColorsByOrder, Spacing } from "../../constants/theme";
import { useFriendBadgesQuery } from "../../hooks/profile/useBadges";
import { useFriendBingosQuery } from "../../hooks/bingos/useBingos";
import { useFriendBooksQuery } from "../../hooks/books/useBooks";
import { useFriendProfileQuery } from "../../hooks/friends/useFriends";
import { useFriendUserBooksQuery } from "../../hooks/books/useUserBooks";
import { isBingoExpired } from "../../lib/date";
import { Bingo } from "../../types";

type Tab = "bingos" | "books" | "stats" | "badges";

export default function FriendDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<Tab>("bingos");

    const {
        data: profile,
        isLoading: isProfileLoading,
        isError: isProfileError,
        refetch: refetchProfile,
    } = useFriendProfileQuery(id);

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
        return <LoadingIndicator />;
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

    const username = profile?.username ?? "Cette personne";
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

    return (
        <Screen edges={["bottom"]}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <PageHero
                    title={profile?.username ? `@${profile.username}` : "Proche"}
                    cat="friends"
                />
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
                                <BingoCardGrid
                                    bingos={activeBingos}
                                    onPress={handleCardPress}
                                    accentByBingoId={accentByBingoId}
                                />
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
                    <FriendLibrary
                        username={username}
                        gridBooks={books ?? []}
                        userBooks={readUserBooks ?? []}
                        favorite={
                            profile?.favorite_book_title
                                ? {
                                      title: profile.favorite_book_title,
                                      author: profile.favorite_book_author,
                                  }
                                : null
                        }
                    />
                )}

                {activeTab === "stats" && (
                    <YearStats
                        books={books}
                        userBooks={readUserBooks}
                        bingos={allFriendBingos}
                        friendId={id}
                        badges={badges}
                        emptyMessage={(year) =>
                            `${username} n'a pas terminé de livre en ${year}`
                        }
                    />
                )}

                {activeTab === "badges" && (
                    <BadgesSection earnedBadges={badges} />
                )}
            </ScrollView>
        </Screen>
    );
}

const styles = StyleSheet.create({
    // PageHero already keeps room above itself.
    scroll: { padding: Spacing.md, paddingTop: 0, flexGrow: 1 },
    bingosView: { gap: Spacing.xxs, flexGrow: 1 },
});
