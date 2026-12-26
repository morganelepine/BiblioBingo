import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AddGridButton } from "./AddGridButton";
import { GlobalBingoCard } from "./GlobalBingoCard";
import { AddGridModal } from "../thematic/AddGridModal";
import { ErrorState } from "../../ui/ErrorState";
import { LoadingIndicator } from "../../ui/LoadingIndicator";
import { PageHero } from "../../ui/PageHero";
import { Colors, Spacing } from "../../../constants/theme";
import { useGuestBingoTemplate } from "../../../hooks/bingos/useGuestBingo";

/**
 * What a signed-out visitor sees on the Bingos tab — the same layout as the
 * authenticated home screen (see AuthenticatedHomeScreen in
 * app/(tabs)/index.tsx): a main grid card and an "Ajouter une grille"
 * button. The card is the real base "constant" grid (useGuestBingoTemplate)
 * and opens the same app/bingo/[id].tsx detail page, which prompts for
 * sign-in on any cell tap. "Ajouter une grille" opens the same AddGridModal
 * a signed-in user gets — a visitor can browse upcoming/available thematic
 * grids there, it's only the "add" action itself that prompts for sign-in
 * (see AddGridModal's guest branch).
 */
export function GuestBingoScreen() {
    const {
        data: bingo,
        isLoading,
        isLoadingError: isError,
        refetch,
    } = useGuestBingoTemplate();
    const [showAddGrid, setShowAddGrid] = useState(false);
    const router = useRouter();

    if (isLoading) {
        return <LoadingIndicator />;
    }

    if (isError || !bingo) {
        return (
            <ErrorState
                message="Oops... Une erreur est survenue lors du chargement des bingos"
                onRetry={() => refetch()}
            />
        );
    }

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <View style={styles.view}>
                <PageHero
                    color={Colors.blockBlue}
                    eyebrow="BiblioBingo"
                    title="Mes bingos"
                />

                <View style={styles.bingosView}>
                    <GlobalBingoCard
                        mainBingo={bingo}
                        onPress={() => router.push(`/bingo/${bingo.id}`)}
                    />
                    <AddGridButton onPress={() => setShowAddGrid(true)} />
                </View>
            </View>

            <AddGridModal
                visible={showAddGrid}
                onClose={() => setShowAddGrid(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    view: {
        padding: Spacing.md,
        flexGrow: 1,
    },
    bingosView: {
        justifyContent: "space-between" as const,
        flex: 1,
    },
});
