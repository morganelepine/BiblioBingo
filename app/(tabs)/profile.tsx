import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet } from "react-native";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppVersionLabel } from "../../components/profile/settings/AppVersionLabel";
import { BookCoverDisplaySection } from "../../components/profile/settings/BookCoverDisplaySection";
import { SeasonalModeSection } from "../../components/profile/settings/SeasonalModeSection";
import { RulesSection } from "../../components/profile/settings/RulesSection";
import { RateAppSection } from "../../components/profile/settings/RateAppSection";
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
import { GuestGate } from "../../components/ui/GuestGate";
import { PageHero } from "../../components/ui/PageHero";
import { TabSwitcher } from "../../components/ui/TabSwitcher";
import { Colors, Spacing } from "../../constants/theme";
import { useAuth } from "../../hooks/useAuth";
import { useBadgesQuery } from "../../hooks/profile/useBadges";
import { useMainBingo } from "../../hooks/bingos/useBingos";
import { useBooksQuery } from "../../hooks/books/useBooks";
import { useProfileQuery } from "../../hooks/profile/useProfile";
import { useUserBooksQuery } from "../../hooks/books/useUserBooks";
import { normalizeReadBooks, uniqueBooks } from "../../lib/stats";
import { NotificationsSection } from "@/components/profile/settings/NotificationsSection";

type Tab = "profile" | "badges" | "cards" | "settings";

export default function ProfileScreen() {
    const { session, loading: authLoading } = useAuth();

    if (authLoading) {
        return <LoadingIndicator />;
    }

    if (!session) {
        return (
            <GuestGate
                color={Colors.blockGreen}
                title="Mon profil"
                message="Connecte-toi pour accéder à ton profil, tes badges et tes cartes."
            />
        );
    }

    return <ProfileScreenContent />;
}

function ProfileScreenContent() {
    const [activeTab, setActiveTab] = useState<Tab>("profile");
    const { user } = useAuth();
    const { mainBingo } = useMainBingo();
    const { data: books } = useBooksQuery();
    const { data: userBooks } = useUserBooksQuery();
    const { data: badges } = useBadgesQuery();
    const {
        data: profile,
        isLoading: isProfileLoading,
        isLoadingError: isProfileError,
        refetch: refetchProfile,
    } = useProfileQuery();

    if (isProfileLoading) {
        return <LoadingIndicator />;
    }

    const readBooks = uniqueBooks(normalizeReadBooks(books, userBooks));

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
            <KeyboardAvoidingView style={styles.flex} behavior="padding">
                <ScrollView
                    contentContainerStyle={styles.container}
                    keyboardShouldPersistTaps="handled"
                >
                    <PageHero
                        color={Colors.blockGreen}
                        eyebrow={user?.email}
                        title={"Mon profil"}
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
                            <ReaderStatusBanner bookCount={readBooks.length} />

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
                            <RateAppSection />

                            <NotificationsSection
                                enabled={profile?.notifications_enabled}
                            />

                            <BookCoverDisplaySection
                                enabled={profile?.show_book_covers}
                            />

                            <SeasonalModeSection />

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
