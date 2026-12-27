import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Shadow,
    Spacing,
} from "../../../constants/theme";
import { getEditionYear } from "../../../lib/date";
import { useSeason } from "../../../lib/season";
import { Bingo } from "../../../types";
import { CardSnow } from "./CardSnow";
import { MiniGrid } from "./MiniGrid";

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

    const title = mainBingo?.title ?? `Le challenge ${getEditionYear()}`;
    const summary = [
        `${completed} case${completed > 1 ? "s" : ""} sur ${total}`,
        `${Math.round(progress * 100)} %`,
    ].join(" ~ ");
    const a11yLabel = `${title}, ${completed} sur ${total} cases complétées`;
    const isSnowy = useSeason() === "christmas";

    return (
        <TouchableOpacity
            style={[styles.card, isSnowy && styles.snowyCard]}
            onPress={onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={a11yLabel}
        >
            {isSnowy && <CardSnow />}

            <View style={isSnowy && styles.snowyHeader}>
                <Text style={styles.title} numberOfLines={2}>
                    {title}
                </Text>
                {mainBingo && <Text style={styles.summary}>{summary}</Text>}
            </View>

            {mainBingo && <MiniGrid cells={mainBingo.cells} />}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.sm,
        boxShadow: Shadow.paper,
        padding: Spacing.md,
        gap: Spacing.sm,
    },
    snowyCard: { paddingVertical: Spacing.xl },
    // Keeps a long title clear of the long icicle on the right.
    snowyHeader: { paddingRight: Spacing.xl },
    title: {
        fontSize: FontSize.bodyXl,
        fontFamily: FontFamily.heading,
        color: Colors.inverseInk,
        textTransform: "uppercase",
    },
    summary: {
        fontSize: FontSize.bodyXs,
        color: Colors.inverseInk,
        paddingTop: Spacing.xxs,
    },
});
