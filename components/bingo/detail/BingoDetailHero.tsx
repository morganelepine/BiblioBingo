import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";
import {
    useAvailableJokerCount,
    useJokerCardType,
} from "../../../hooks/profile/useCards";
import { CardInfoModal } from "../../ui/CardInfoModal";
import { ProgressBar } from "../home/ProgressBar";

interface BingoDetailHeroProps {
    gridSize: number;
    completed: number;
    /** The block's color, dark for the main grid as on its home card. */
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
    const isComplete = gridSize > 0 && completed === gridSize;
    const isDark = accent === Colors.blockNavy;
    const ink = isDark ? Colors.inverseInk : Colors.ink;

    return (
        <View style={[styles.hero, { backgroundColor: accent }]}>
            <View style={styles.line}>
                <Text style={[styles.title, { color: ink }]}>
                    {isComplete
                        ? "Bingo terminé !"
                        : `${completed} case${completed > 1 ? "s" : ""} sur ${gridSize}`}
                </Text>
            </View>
            {!isComplete && (
                <ProgressBar
                    completed={completed}
                    total={gridSize}
                    color={ink}
                    backgroundColor={
                        isDark ? Colors.outlineOnDark : Colors.canvas
                    }
                />
            )}
            <CardInfoModal
                cardType={
                    !readOnly && showJokerInfo ? (jokerCardType ?? null) : null
                }
                count={jokerCount}
                onClose={() => setShowJokerInfo(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    hero: {
        gap: Spacing.xs,
        marginHorizontal: Spacing.md,
        marginBottom: Spacing.md,
        padding: Spacing.md,
        borderRadius: BorderRadius.sm,
    },
    title: { fontSize: FontSize.bodyLg, fontFamily: FontFamily.heading },
    line: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
    },
});
