import { Image } from "expo-image";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useSeason } from "../../../lib/season";
import { Bingo } from "../../../types";
import { CardHeader } from "./CardHeader";
import { ProgressBar, progressBarStyles } from "./ProgressBar";
import { CardCaption } from "./CardCaption";

type Props = {
    mainBingo?: Bingo;
    onPress: () => void;
};

export function GlobalBingoCard({ mainBingo, onPress }: Readonly<Props>) {
    const completed = mainBingo
        ? mainBingo.cells.filter((c) => c.completed).length
        : 0;
    const total = mainBingo ? mainBingo.grid_size : 0;
    const progress = total > 0 ? completed / total : 0;

    const title = mainBingo ? mainBingo.title : "Le challenge 2026";
    const a11yLabel = `${title}, ${completed} sur ${total} cases complétées`;
    const season = useSeason();

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={a11yLabel}
        >
            {season === "christmas" && (
                <Image
                    source={require("../../../assets/seasonal/main-card-snow.png")}
                    style={styles.background}
                    contentFit="cover"
                    cachePolicy="memory"
                    accessible={false}
                />
            )}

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
                style={progressBarStyles.inCard}
            />

            <CardCaption
                completed={completed}
                total={total}
                color={Colors.inverseInk}
                marginTop={Spacing.sm}
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.xs,
    },
    background: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: BorderRadius.lg,
    },
    badge: {
        backgroundColor: "rgba(255,255,255,0.15)",
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.sm,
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
});
