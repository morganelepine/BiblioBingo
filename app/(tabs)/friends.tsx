import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { SafeAreaView } from "react-native-safe-area-context";
import { FriendCard } from "../../components/friends/FriendCard";
import { FriendRequestCard } from "../../components/friends/FriendRequestCard";
import { AuthPromptModal } from "../../components/ui/AuthPromptModal";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { PageHero } from "../../components/ui/PageHero";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { useAuth } from "../../hooks/useAuth";
import {
    useFriendshipsQuery,
    useRemoveFriendship,
    useRespondToFriendRequest,
} from "../../hooks/friends/useFriends";
import { useProfileQuery } from "../../hooks/profile/useProfile";
import { AppAlert } from "../../lib/appAlert";
import { PublicProfile } from "../../types";

export default function FriendsScreen() {
    const { loading: authLoading } = useAuth();

    if (authLoading) {
        return <LoadingIndicator />;
    }

    return <FriendsScreenContent />;
}

function FriendsScreenContent() {
    const router = useRouter();
    const { session } = useAuth();
    const isGuest = !session;
    const { data: profile } = useProfileQuery();
    const {
        data: friendships,
        isLoading,
        isLoadingError: isError,
        refetch,
    } = useFriendshipsQuery();
    const respondToRequest = useRespondToFriendRequest();
    const removeFriendship = useRemoveFriendship();
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);

    function handleSearchPress() {
        if (isGuest) {
            setShowAuthPrompt(true);
            return;
        }
        if (!profile?.username) {
            AppAlert.alert(
                "Choisis un pseudo",
                "Il te faut un pseudo pour que tes ami·e·s puissent te retrouver et pour en ajouter toi-même.\n\nTu peux l'ajouter depuis ton profil.",
                [
                    {
                        text: "J'y vais !",
                        onPress: () => router.push("/profile"),
                    },
                    { text: "Annuler", style: "cancel" },
                ],
            );
            return;
        }
        router.push("/friends/search");
    }

    const friends = friendships?.filter((f) => f.status === "accepted") ?? [];
    const incoming =
        friendships?.filter(
            (f) => f.status === "pending" && f.direction === "incoming",
        ) ?? [];
    const outgoing =
        friendships?.filter(
            (f) => f.status === "pending" && f.direction === "outgoing",
        ) ?? [];

    function handleOpenFriend(profile: PublicProfile) {
        router.push(`/friends/${profile.id}`);
    }

    function handleRemoveFriend(friendshipId: string, username: string) {
        AppAlert.alert(
            "Retirer cet·te ami·e",
            `@${username} ne pourra plus voir tes lectures et tu ne verras plus les siennes.`,
            [
                {
                    text: "Retirer",
                    onPress: () => removeFriendship.mutate(friendshipId),
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }

    if (isLoading) {
        return <LoadingIndicator />;
    }

    if (isError) {
        return (
            <ErrorState
                message="Oops... Une erreur est survenue lors du chargement de tes ami·e·s"
                onRetry={() => refetch()}
            />
        );
    }

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <PageHero
                    color={Colors.blockMauve}
                    eyebrow="BiblioBingo"
                    title="Ma commu"
                />

                <TouchableOpacity
                    style={styles.addButton}
                    onPress={handleSearchPress}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Ajouter un·e ami·e"
                >
                    <Ionicons
                        name="add-outline"
                        size={18}
                        color={Colors.inkMuted}
                    />
                    <Text style={styles.addButtonText}>
                        Ajouter un·e proche
                    </Text>
                </TouchableOpacity>

                {incoming.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>
                            {incoming.length > 1
                                ? `Demandes reçues (${incoming.length})`
                                : `Demande reçue (${incoming.length})`}
                        </Text>
                        {incoming.map((request) => (
                            <FriendRequestCard
                                key={request.id}
                                profile={request.profile}
                                onAccept={() =>
                                    respondToRequest.mutate({
                                        friendshipId: request.id,
                                        accept: true,
                                    })
                                }
                                onDecline={() =>
                                    respondToRequest.mutate({
                                        friendshipId: request.id,
                                        accept: false,
                                    })
                                }
                                declineAccessibilityLabel={`Refuser la demande de @${request.profile.username}`}
                                color={Colors.blockBlue}
                            />
                        ))}
                    </View>
                )}

                {outgoing.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>
                            {outgoing.length > 1
                                ? `Demandes envoyées (${outgoing.length})`
                                : `Demande envoyée (${outgoing.length})`}
                        </Text>
                        {outgoing.map((request) => (
                            <FriendRequestCard
                                key={request.id}
                                profile={request.profile}
                                onDecline={() =>
                                    respondToRequest.mutate({
                                        friendshipId: request.id,
                                        accept: false,
                                    })
                                }
                                declineAccessibilityLabel={`Annuler la demande envoyée à @${request.profile.username}`}
                                color={Colors.blockGreen}
                            />
                        ))}
                    </View>
                )}

                <View style={styles.section}>
                    {friends.length === 0 &&
                        incoming.length === 0 &&
                        outgoing.length === 0 && (
                            <EmptyState message="Ajoute tes proches pour construire ta communauté&nbsp;!" />
                        )}

                    {friends.length > 0 && (
                        <>
                            {(outgoing.length > 0 || incoming.length > 0) && (
                                <Text style={styles.sectionLabel}>
                                    Ma communauté ({friends.length})
                                </Text>
                            )}
                            {friends.map((friendship) => (
                                <FriendCard
                                    key={friendship.id}
                                    profile={friendship.profile}
                                    onPress={handleOpenFriend}
                                    onRemove={(profile) =>
                                        handleRemoveFriend(
                                            friendship.id,
                                            profile.username,
                                        )
                                    }
                                />
                            ))}
                        </>
                    )}
                </View>
            </ScrollView>

            <AuthPromptModal
                visible={showAuthPrompt}
                onClose={() => setShowAuthPrompt(false)}
                message="Connecte-toi pour ajouter un·e proche."
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    scroll: { padding: Spacing.md, flexGrow: 1 },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    section: { marginTop: Spacing.md },
    sectionLabel: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        marginBottom: Spacing.xs,
    },
    addButton: {
        flexDirection: "row",
        gap: Spacing.xs,
        borderStyle: "dashed",
        borderWidth: 2,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        alignItems: "center",
        justifyContent: "center",
    },
    addButtonText: {
        fontSize: FontSize.button,
        fontFamily: FontFamily.mono,
        color: Colors.inkMuted,
        letterSpacing: 0.5,
        textTransform: "uppercase",
    },
});
