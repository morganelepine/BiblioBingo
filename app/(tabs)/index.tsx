import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { SafeAreaView } from "react-native-safe-area-context";
import { AddGridButton } from "../../components/bingo/home/AddGridButton";
import { AddGridModal } from "../../components/bingo/thematic/AddGridModal";
import { BingoCard } from "../../components/bingo/home/BingoCard";
import { ExpiredBingosSection } from "../../components/bingo/home/ExpiredBingosSection";
import { GlobalBingoCard } from "../../components/bingo/home/GlobalBingoCard";
import { GuestBingoScreen } from "../../components/bingo/home/GuestBingoScreen";
import { ReadingCorner } from "../../components/reading/ReadingCorner";
import { ErrorState } from "../../components/ui/ErrorState";
import { PageHero } from "../../components/ui/PageHero";
import {
    assignBlockColorsByOrder,
    Colors,
    Spacing,
} from "../../constants/theme";
import { useAuth } from "../../hooks/useAuth";
import { useMainBingo } from "../../hooks/bingos/useBingos";
import { useThematicExpiryAlerts } from "../../hooks/bingos/useThematicExpiryAlerts";
import { isBingoComplete } from "../../lib/bingo";
import { isBingoExpired } from "../../lib/date";
import { Bingo } from "../../types";

export default function HomeScreen() {
    const { session, loading: authLoading } = useAuth();

    if (authLoading) {
        return <LoadingIndicator />;
    }

    if (!session) {
        return <GuestBingoScreen />;
    }

    return <AuthenticatedHomeScreen />;
}

function AuthenticatedHomeScreen() {
    const {
        data: bingos,
        mainBingo,
        isLoading,
        isLoadingError: isError,
        refetch,
    } = useMainBingo();

    const router = useRouter();

    const [showAddGrid, setShowAddGrid] = useState(false);

    const thematicBingos = bingos?.filter((b) => b.kind !== "constant") ?? [];
    const validThematicBingos = thematicBingos
        .filter((b) => !isBingoExpired(b.valid_until))
        .sort(
            (a, b) => Number(isBingoComplete(a)) - Number(isBingoComplete(b)),
        );
    const expiredThematicBingos = thematicBingos.filter((b) =>
        isBingoExpired(b.valid_until),
    );
    // thematicBingos is oldest → newest (see useBingosQuery), so active and
    // expired grids share one stable creation-order sequence.
    const accentByBingoId = assignBlockColorsByOrder(
        thematicBingos.map((b) => b.id),
    );

    useThematicExpiryAlerts(bingos);

    function handleCardPress(bingo: Bingo) {
        router.push(`/bingo/${bingo.id}`);
    }

    function handleGlobalPress() {
        if (mainBingo) {
            router.push(`/bingo/${mainBingo.id}`);
        }
    }

    if (isLoading) {
        return <LoadingIndicator />;
    }

    if (isError) {
        return (
            <ErrorState
                message="Oops... Une erreur est survenue lors du chargement des bingos"
                onRetry={() => refetch()}
            />
        );
    }

    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <PageHero
                    color={Colors.blockBlue}
                    eyebrow="BiblioBingo"
                    title="Mes bingos"
                />

                <ReadingCorner />

                <View style={styles.bingosView}>
                    <GlobalBingoCard
                        mainBingo={mainBingo}
                        onPress={handleGlobalPress}
                    />

                    {validThematicBingos.map((bingo) => (
                        <BingoCard
                            key={bingo.id}
                            bingo={bingo}
                            onPress={handleCardPress}
                            accent={
                                accentByBingoId.get(bingo.id) ??
                                Colors.blockGreen
                            }
                        />
                    ))}
                </View>

                <AddGridButton onPress={() => setShowAddGrid(true)} />

                <ExpiredBingosSection
                    bingos={expiredThematicBingos}
                    onPress={handleCardPress}
                    accentByBingoId={accentByBingoId}
                />
            </ScrollView>

            <AddGridModal
                visible={showAddGrid}
                onClose={() => setShowAddGrid(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    scroll: {
        padding: Spacing.md,
        flexGrow: 1,
    },
    bingosView: { gap: Spacing.xs, flexGrow: 1 },
});
