import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { LoadingIndicator } from "../../components/ui/LoadingIndicator";
import { AddGridButton } from "../../components/bingo/home/AddGridButton";
import { AddGridModal } from "../../components/bingo/thematic/AddGridModal";
import { BingoCardGrid } from "../../components/bingo/home/BingoCardGrid";
import { ExpiredBingosSection } from "../../components/bingo/home/ExpiredBingosSection";
import { GlobalBingoCard } from "../../components/bingo/home/GlobalBingoCard";
import { GuestBingoScreen } from "../../components/bingo/home/GuestBingoScreen";
import { homeStyles } from "../../components/bingo/home/homeLayout";
import { CardHand } from "../../components/profile/cards/CardHand";
import { ReadingCorner } from "../../components/reading/ReadingCorner";
import { ErrorState } from "../../components/ui/ErrorState";
import { Screen } from "../../components/ui/Screen";
import { assignBlockColorsByOrder } from "../../constants/theme";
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
    // Past annual grids included, but not the main one: it keeps its own card
    // until the yearly renewal replaces it, a few hours after it expires.
    const expiredBingos = (bingos ?? []).filter(
        (b) => isBingoExpired(b.valid_until) && b.id !== mainBingo?.id,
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
        <Screen edges={["top"]}>
            <ScrollView
                contentContainerStyle={homeStyles.scroll}
                keyboardShouldPersistTaps="handled"
            >
                <ReadingCorner />

                <GlobalBingoCard
                    mainBingo={mainBingo}
                    onPress={handleGlobalPress}
                />

                <BingoCardGrid
                    bingos={validThematicBingos}
                    onPress={handleCardPress}
                    accentByBingoId={accentByBingoId}
                />

                <CardHand />

                {/* Together: the toggle has its own spacing. */}
                <View style={homeStyles.bottom}>
                    <AddGridButton onPress={() => setShowAddGrid(true)} />
                    <ExpiredBingosSection
                        bingos={expiredBingos}
                        onPress={handleCardPress}
                        accentByBingoId={accentByBingoId}
                    />
                </View>
            </ScrollView>

            <AddGridModal
                visible={showAddGrid}
                onClose={() => setShowAddGrid(false)}
            />
        </Screen>
    );
}
