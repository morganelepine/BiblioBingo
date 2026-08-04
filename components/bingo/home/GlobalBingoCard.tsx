import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { Bingo } from "../../../types";
import { CardHeader } from "./CardHeader";
import { ProgressBar } from "./ProgressBar";
import { CardCaption } from "./CardCaption";

type Props = {
    globalBingos: Bingo[];
    mainBingoId?: string;
    onPress: () => void;
};

export function GlobalBingoCard({
    globalBingos,
    mainBingoId,
    onPress,
}: Readonly<Props>) {
    const activeBingo = mainBingoId
        ? (globalBingos.find((b) => b.id === mainBingoId) ?? null)
        : null;

    const completed = activeBingo
        ? activeBingo.cells.filter((c) => c.completed).length
        : 0;
    const total = activeBingo ? activeBingo.grid_size : 0;
    const progress = total > 0 ? completed / total : 0;

    const title = activeBingo ? activeBingo.title : "Le challenge 2026";
    const a11yLabel = activeBingo
        ? `${title}, ${completed} sur ${total} cases complétées`
        : `${title} — Choisis la taille de ta grille principale pour commencer le challenge`;

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={a11yLabel}
        >
            <View style={styles.badge}>
                <Text style={styles.badgeText}>Challenge 2026</Text>
            </View>

            <CardHeader
                title={title}
                progress={progress}
                titleColor={Colors.inverseInk}
            />

            <ProgressBar
                completed={completed}
                total={total}
                color={Colors.inverseInk}
                backgroundColor="rgba(255,255,255,0.2)"
            />

            {activeBingo ? (
                <CardCaption
                    completed={completed}
                    total={total}
                    color={Colors.inverseInk}
                    marginTop={Spacing.sm}
                />
            ) : (
                <Text style={styles.cta}>Choisis la taille de ta grille →</Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
    },
    badge: {
        backgroundColor: "rgba(255,255,255,0.15)",
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.xs,
        paddingVertical: 3,
        alignSelf: "flex-start",
        marginBottom: Spacing.sm,
    },
    badgeText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.inverseInk,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
    cta: {
        fontSize: FontSize.bodySm,
        color: Colors.inverseInk,
        opacity: 0.6,
        marginTop: Spacing.sm,
    },
});
