import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { AddGridButton } from "./AddGridButton";
import { GlobalBingoCard } from "./GlobalBingoCard";
import { homeStyles } from "./homeLayout";
import { AddGridModal } from "../thematic/AddGridModal";
import { ReadingCorner } from "../../reading/ReadingCorner";
import { ErrorState } from "../../ui/ErrorState";
import { LoadingIndicator } from "../../ui/LoadingIndicator";
import { Screen } from "../../ui/Screen";
import { useGuestBingoTemplate } from "../../../hooks/bingos/useGuestBingo";

/**
 * What a signed-out visitor sees on the Bingos tab — the same layout as the
 * authenticated home screen (see AuthenticatedHomeScreen in
 * app/(tabs)/index.tsx): the reading block, a main grid card and an
 * "Ajouter une grille" button. The reading block is empty, and looking for a
 * book prompts for sign-in (see ReadingCorner). The card is the real base "constant" grid (useGuestBingoTemplate)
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
        <Screen edges={["top"]}>
            <ScrollView contentContainerStyle={homeStyles.scroll}>
                <ReadingCorner />
                <GlobalBingoCard
                    mainBingo={bingo}
                    onPress={() => router.push(`/bingo/${bingo.id}`)}
                />
                <View style={homeStyles.bottom}>
                    <AddGridButton onPress={() => setShowAddGrid(true)} />
                </View>
            </ScrollView>

            <AddGridModal
                visible={showAddGrid}
                onClose={() => setShowAddGrid(false)}
            />
        </Screen>
    );
}
