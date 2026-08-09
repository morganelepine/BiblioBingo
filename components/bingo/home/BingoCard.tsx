import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { getDaysUntil } from "../../../lib/date";
import { Bingo } from "../../../types";
import { CardHeader } from "./CardHeader";
import { ProgressBar } from "./ProgressBar";
import { CardCaption } from "./CardCaption";

type Props = {
    bingo: Bingo;
    onPress: (bingo: Bingo) => void;
    /** Background color, assigned by the caller from the grid's creation rank
     * (see assignBlockColorsByOrder) rather than computed here,
     * so every screen that lists the same grids agrees on its color. */
    accent: string;
};

function getDaySuffix(days: number | null): string | undefined {
    if (days === null || days < 0) return undefined;
    if (days === 0) return "Dernier jour !";
    const plural = days > 1 ? "s" : "";
    return `${days} jour${plural} restant${plural}`;
}

export function BingoCard({ bingo, onPress, accent }: Readonly<Props>) {
    const completed = bingo.cells.filter((c) => c.completed).length;
    const total = bingo.grid_size;
    const progress = total > 0 ? completed / total : 0;

    const daysRemaining = bingo.valid_until
        ? getDaysUntil(bingo.valid_until)
        : null;
    const daySuffix = getDaySuffix(daysRemaining);

    const a11yLabel = [
        bingo.title,
        `${completed} sur ${total} cases complétées`,
        daySuffix,
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <TouchableOpacity
            style={[styles.card, { backgroundColor: accent }]}
            onPress={() => onPress(bingo)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={a11yLabel}
        >
            {bingo.kind === "thematic" && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>Thématique</Text>
                </View>
            )}

            <CardHeader title={bingo.title} progress={progress} />

            {completed !== total && progress !== 0 && (
                <ProgressBar
                    completed={completed}
                    total={total}
                    color={Colors.primary}
                    backgroundColor="rgba(0,0,0,0.12)"
                />
            )}

            <CardCaption
                completed={completed}
                total={total}
                marginTop={Spacing.sm}
                suffix={daySuffix}
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.sm,
    },
    badge: {
        backgroundColor: "rgba(255,255,255,0.15)",
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.xs,
        paddingVertical: 3,
        alignSelf: "flex-start",
        marginBottom: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.primary,
    },
    badgeText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.primary,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
});
