import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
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
import { AddGridModal } from "../../components/bingo/thematic/AddGridModal";
import { BingoCard } from "../../components/bingo/home/BingoCard";
import { ExpiredBingosSection } from "../../components/bingo/home/ExpiredBingosSection";
import { GlobalBingoCard } from "../../components/bingo/home/GlobalBingoCard";
import { ErrorState } from "../../components/ui/ErrorState";
import { PageHero } from "../../components/ui/PageHero";
import {
    assignBlockColorsByOrder,
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { useMainBingo } from "../../hooks/bingos/useBingos";
import { useThematicExpiryAlerts } from "../../hooks/bingos/useThematicExpiryAlerts";
import { isBingoExpired } from "../../lib/date";
import { Bingo } from "../../types";

export default function HomeScreen() {
    const {
        data: bingos,
        mainBingo,
        isLoading,
        isError,
        refetch,
    } = useMainBingo();

    const router = useRouter();

    const [showAddGrid, setShowAddGrid] = useState(false);

    const thematicBingos = bingos?.filter((b) => b.kind !== "constant") ?? [];
    const validThematicBingos = thematicBingos.filter(
        (b) => !isBingoExpired(b.valid_until),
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
            <ScrollView contentContainerStyle={styles.scroll}>
                <PageHero
                    color={Colors.blockBlue}
                    eyebrow="BiblioBingo"
                    title="Mes bingos"
                />

                <View style={styles.bingosView}>
                    <View style={{ marginBottom: Spacing.sm }}>
                        <GlobalBingoCard
                            mainBingo={mainBingo}
                            onPress={handleGlobalPress}
                        />
                    </View>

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

                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setShowAddGrid(true)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Ajouter une grille thématique"
                >
                    <Ionicons
                        name="add-outline"
                        size={18}
                        color={Colors.inkMuted}
                    />
                    <Text style={styles.addButtonText}>Ajouter une grille</Text>
                </TouchableOpacity>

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
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    bingosView: { gap: Spacing.xs, flexGrow: 1 },
    addButton: {
        display: "flex",
        flexDirection: "row",
        gap: Spacing.xs,
        borderStyle: "dashed",
        borderWidth: 2,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        marginTop: Spacing.xs,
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
