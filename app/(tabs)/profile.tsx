import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from "react-native";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { SafeAreaView } from "react-native-safe-area-context";
import { BadgesSection } from "../../components/profile/BadgesSection";
import { BookCoverDisplaySection } from "../../components/profile/BookCoverDisplaySection";
import { DeleteAccountButton } from "../../components/profile/DeleteAccountButton";
import { FavoriteBookSection } from "../../components/profile/FavoriteBookSection";
import { MainGridSection } from "../../components/profile/MainGridSection";
import { NotificationsSection } from "../../components/profile/NotificationsSection";
import { ProfileStats } from "../../components/profile/ProfileStats";
import { ReaderStatusBanner } from "../../components/profile/ReaderStatusBanner";
import { RulesSection } from "../../components/profile/RulesSection";
import { SignOutButton } from "../../components/profile/SignOutButton";
import { UsernameSection } from "../../components/profile/UsernameSection";
import { PrivacyPolicySection } from "../../components/profile/PrivacyPolicySection";
import { ErrorState } from "../../components/ui/ErrorState";
import { PageHero } from "../../components/ui/PageHero";
import { TabSwitcher } from "../../components/ui/TabSwitcher";
import { Colors, Spacing } from "../../constants/theme";
import { useAuth } from "../../hooks/useAuth";
import { useBadgesQuery } from "../../hooks/useBadges";
import { useBingosQuery } from "../../hooks/useBingos";
import { useBooksQuery } from "../../hooks/useBooks";
import { useProfileQuery } from "../../hooks/useProfile";
import { useUserBooksQuery } from "../../hooks/useUserBooks";
import { isBingoComplete } from "../../lib/bingo";
import { isBingoExpired } from "../../lib/date";

type Tab = "profile" | "badges" | "settings";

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

    const bookCount =
        (books?.length ?? 0) +
        (userBooks?.filter((b) => b.status === "read").length ?? 0);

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
                        bookCount={bookCount}
                        badgeCount={badges?.length ?? 0}
                    />

                    <TabSwitcher
                        active={activeTab}
                        onChange={setActiveTab}
                        tabs={[
                            { key: "profile", label: "Profil" },
                            { key: "badges", label: "Badges" },
                            {
                                key: "settings",
                                label: "Paramètres",
                                accessibilityLabel:
                                    "Paramètres de l'application",
                            },
                        ]}
                        style={{ marginBottom: Spacing.md }}
                    />

                    {activeTab === "profile" && (
                        <>
                            <ReaderStatusBanner bookCount={bookCount} />

                            <MainGridSection
                                mainBingo={bingos?.find(
                                    (b) => b.id === profile?.main_user_bingo_id,
                                )}
                            />
                            <FavoriteBookSection
                                title={profile?.favorite_book_title}
                                author={profile?.favorite_book_author}
                            />
                        </>
                    )}

                    {activeTab === "badges" && (
                        <BadgesSection earnedBadges={badges} />
                    )}

                    {activeTab === "settings" && (
                        <>
                            <UsernameSection username={profile?.username} />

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
