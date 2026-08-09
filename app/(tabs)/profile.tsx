import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from "react-native";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProfileStats } from "../../components/profile/ProfileStats";
import { AppVersionLabel } from "../../components/profile/settings/AppVersionLabel";
import { BookCoverDisplaySection } from "../../components/profile/settings/BookCoverDisplaySection";
import { RulesSection } from "../../components/profile/settings/RulesSection";
import { PrivacyPolicySection } from "../../components/profile/settings/PrivacyPolicySection";
import { SignOutButton } from "../../components/profile/settings/SignOutButton";
import { DeleteAccountButton } from "../../components/profile/settings/DeleteAccountButton";
import { FavoriteBookSection } from "../../components/profile/profile/FavoriteBookSection";
import { MainGridSection } from "../../components/profile/profile/MainGridSection";
import { ReaderStatusBanner } from "../../components/profile/profile/ReaderStatusBanner";
import { UsernameSection } from "../../components/profile/profile/UsernameSection";
import { BadgesSection } from "../../components/profile/badges/BadgesSection";
import { CardsSection } from "../../components/profile/cards/CardsSection";
import { ErrorState } from "../../components/ui/ErrorState";
import { PageHero } from "../../components/ui/PageHero";
import { TabSwitcher } from "../../components/ui/TabSwitcher";
import { Colors, Spacing } from "../../constants/theme";
import { useAuth } from "../../hooks/useAuth";
import { useBadgesQuery } from "../../hooks/profile/useBadges";
import { useBingosQuery } from "../../hooks/bingos/useBingos";
import { useBooksQuery } from "../../hooks/books/useBooks";
import { useProfileQuery } from "../../hooks/profile/useProfile";
import { useUserBooksQuery } from "../../hooks/books/useUserBooks";
import { isBingoComplete } from "../../lib/bingo";
import { getDateYear, isBingoExpired, getCurrentYear } from "../../lib/date";
import { NotificationsSection } from "@/components/profile/settings/NotificationsSection";

type Tab = "profile" | "badges" | "cards" | "settings";

export default function ProfileScreen() {
    const [activeTab, setActiveTab] = useState<Tab>("profile");
    const { user } = useAuth();
    const { data: bingos } = useBingosQuery();
    const { data: books } = useBooksQuery();
    const { data: userBooks } = useUserBooksQuery();
    const { data: badges } = useBadgesQuery();
    const {
        data: profile,
        isLoading: isProfileLoading,
        isError: isProfileError,
        refetch: refetchProfile,
    } = useProfileQuery();

    if (isProfileLoading) {
        return <LoadingIndicator />;
    }

    const mainBingo = bingos?.find((b) => b.id === profile?.main_user_bingo_id);

    // Lifetime count feeds the reader status ladder.
    // The profile's "Livres dévorés" tile, on the other hand,
    // only counts books read during the main grid's challenge year.
    const lifetimeBookCount =
        (books?.length ?? 0) +
        (userBooks?.filter((b) => b.status === "read").length ?? 0);

    const currentYear = getCurrentYear();
    const isInMainYear = (readAt?: string) =>
        (getDateYear(readAt) ?? currentYear) === currentYear;
    const yearBookCount =
        (books?.filter((b) => isInMainYear(b.read_at)).length ?? 0) +
        (userBooks?.filter(
            (b) => b.status === "read" && isInMainYear(b.read_at),
        ).length ?? 0);

    if (isProfileError) {
        return (
            <SafeAreaView style={styles.safe} edges={["top"]}>
                <ErrorState
                    message="Oops... Une erreur est survenue lors du chargement de ton profil"
                    onRetry={() => refetchProfile()}
                />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                <ScrollView
                    contentContainerStyle={styles.container}
                    keyboardShouldPersistTaps="handled"
                >
                    <PageHero
                        color={Colors.blockGreen}
                        eyebrow={user?.email}
                        title={"Mon profil"}
                    />

                    <ProfileStats
                        completedBingoCount={
                            bingos?.filter((b) => isBingoComplete(b)).length ??
                            0
                        }
                        bingoCount={
                            bingos?.filter(
                                (b) =>
                                    !isBingoExpired(b.valid_until) &&
                                    !isBingoComplete(b),
                            ).length ?? 0
                        }
                        bookCount={yearBookCount}
                        badgeCount={badges?.length ?? 0}
                    />

                    <TabSwitcher
                        active={activeTab}
                        onChange={setActiveTab}
                        tabs={[
                            { key: "profile", label: "Profil" },
                            { key: "badges", label: "Badges" },
                            {
                                key: "cards",
                                label: "Cartes",
                                accessibilityLabel: "Cartes à jouer",
                            },
                            {
                                key: "settings",
                                label: "Paramètres",
                                icon: "settings-outline",
                                accessibilityLabel:
                                    "Paramètres de l'application",
                            },
                        ]}
                        style={{ marginBottom: Spacing.md }}
                    />

                    {activeTab === "profile" && (
                        <>
                            <ReaderStatusBanner bookCount={lifetimeBookCount} />

                            <UsernameSection username={profile?.username} />

                            <MainGridSection mainBingo={mainBingo} />
                            <FavoriteBookSection
                                title={profile?.favorite_book_title}
                                author={profile?.favorite_book_author}
                            />
                        </>
                    )}

                    {activeTab === "badges" && (
                        <BadgesSection earnedBadges={badges} />
                    )}

                    {activeTab === "cards" && <CardsSection />}

                    {activeTab === "settings" && (
                        <>
                            <NotificationsSection
                                enabled={profile?.notifications_enabled}
                            />

                            <BookCoverDisplaySection
                                enabled={profile?.show_book_covers}
                            />

                            <RulesSection />

                            <PrivacyPolicySection />

                            <SignOutButton />

                            <DeleteAccountButton />

                            <AppVersionLabel />
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    flex: { flex: 1 },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    container: {
        padding: Spacing.md,
    },
});
