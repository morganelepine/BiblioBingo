import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    SearchResultRow,
    SearchResultStatus,
} from "../../components/friends/SearchResultRow";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchBar } from "../../components/ui/SearchBar";
import { Colors, Spacing } from "../../constants/theme";
import {
    useFriendshipsQuery,
    useSearchProfiles,
    useSendFriendRequest,
} from "../../hooks/friends/useFriends";
import { ApiError } from "../../lib/api";
import { AppAlert } from "../../lib/appAlert";
import { PublicProfile } from "../../types";

export default function FriendSearchScreen() {
    const [query, setQuery] = useState("");
    const { data: friendships } = useFriendshipsQuery();
    const { data: results, isLoading } = useSearchProfiles(query);
    const sendRequest = useSendFriendRequest();

    function statusFor(profileId: string): SearchResultStatus {
        const friendship = friendships?.find((f) => f.profile.id === profileId);
        if (!friendship) return "none";
        if (friendship.status === "accepted") return "friends";
        if (friendship.direction === "outgoing") return "pending_sent";
        return "pending_received";
    }

    async function handleAdd(profile: PublicProfile) {
        try {
            await sendRequest.mutateAsync(profile.id);
        } catch (error) {
            // Already linked (e.g. they asked meanwhile): the list will show it.
            if (error instanceof ApiError && error.status === 409) return;
            AppAlert.alert("Erreur", "Impossible d'envoyer la demande");
        }
    }

    return (
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
            <View style={styles.searchBar}>
                <SearchBar
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Rechercher un pseudo"
                    accessibilityLabel="Rechercher un pseudo"
                    autoFocus
                />
            </View>

            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                {isLoading && (
                    <ActivityIndicator
                        size="small"
                        color={Colors.primary}
                        style={styles.loader}
                    />
                )}

                {!isLoading &&
                    query.trim().length >= 2 &&
                    (results?.length ?? 0) === 0 && (
                        <EmptyState message="Aucun·e utilisateur·ice trouvé·e" />
                    )}

                {results?.map((profile) => (
                    <SearchResultRow
                        key={profile.id}
                        profile={profile}
                        status={statusFor(profile.id)}
                        onAdd={() => handleAdd(profile)}
                    />
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    searchBar: { padding: Spacing.md, paddingBottom: Spacing.xs },
    scroll: { padding: Spacing.md, paddingTop: 0, flexGrow: 1 },
    loader: { marginTop: Spacing.md },
});
