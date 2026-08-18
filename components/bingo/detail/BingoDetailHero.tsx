import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import {
    useAvailableJokerCount,
    useJokerCardType,
} from "../../../hooks/profile/useCards";
import { CardInfoModal } from "../../ui/CardInfoModal";

interface BingoDetailHeroProps {
    gridSize: number;
    completed: number;
    accent: string;
    readOnly: boolean;
}

export function BingoDetailHero({
    gridSize,
    completed,
    accent,
    readOnly,
}: Readonly<BingoDetailHeroProps>) {
    const jokerCount = useAvailableJokerCount();
    const jokerCardType = useJokerCardType();
    const [showJokerInfo, setShowJokerInfo] = useState(false);
    const percent = gridSize > 0 ? Math.round((completed / gridSize) * 100) : 0;
    const remaining = gridSize - completed;
    const isComplete = gridSize > 0 && remaining === 0;
    const plural = remaining > 1 ? "s" : "";
    const bookLabel = completed > 1 ? "livres lus" : "livre lu";
    const subLabel = isComplete
        ? "Bingo terminé !"
        : `${completed} ${bookLabel} · ${remaining} case${plural} restante${plural}`;

    return (
        <View style={[styles.hero, { backgroundColor: accent }]}>
            {!readOnly && jokerCount > 0 && (
                <TouchableOpacity
                    style={styles.jokerBadge}
                    onPress={() => setShowJokerInfo(true)}
                    accessibilityRole="button"
                    accessibilityLabel={`${jokerCount} joker${jokerCount > 1 ? "s" : ""} disponible${jokerCount > 1 ? "s" : ""}. Voir le détail`}
                >
                    <Text style={styles.jokerBadgeText}>🃏</Text>
                </TouchableOpacity>
            )}
            <CardInfoModal
                cardType={
                    !readOnly && showJokerInfo ? (jokerCardType ?? null) : null
                }
                count={jokerCount}
                onClose={() => setShowJokerInfo(false)}
            />
            {!isComplete && (
                <>
                    <Text style={styles.percent}>{percent} %</Text>
                    <View style={styles.progressTrack}>
                        <View
                            style={[
                                styles.progressFill,
                                { width: `${percent}%` },
                            ]}
                        />
                    </View>
                </>
            )}
            <Text style={isComplete ? styles.completed : styles.sub}>
                {subLabel}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    hero: {
        margin: Spacing.sm,
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        alignItems: "center",
    },
    jokerBadge: {
        position: "absolute",
        top: Spacing.sm,
        right: Spacing.sm,
        backgroundColor: "rgba(255,255,255,0.55)",
        borderRadius: BorderRadius.pill,
        padding: Spacing.sm,
    },
    jokerBadgeText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    percent: {
        fontSize: FontSize.displaySm,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        letterSpacing: -1,
        marginBottom: Spacing.xxs,
    },
    progressTrack: {
        width: "100%",
        height: 8,
        backgroundColor: "rgba(0,0,0,0.12)",
        borderRadius: BorderRadius.full,
        overflow: "hidden",
        marginBottom: Spacing.sm,
    },
    progressFill: {
        height: "100%",
        backgroundColor: Colors.ink,
        borderRadius: BorderRadius.full,
    },
    sub: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
        textTransform: "uppercase",
        letterSpacing: 0.6,
    },
    completed: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.body,
        textTransform: "uppercase",
        letterSpacing: 0.6,
    },
});
