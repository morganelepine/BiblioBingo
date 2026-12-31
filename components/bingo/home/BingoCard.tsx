import { Image } from "expo-image";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Shadow,
    Spacing,
} from "../../../constants/theme";
import { isAlphabetGrid } from "../../../lib/alphabetGrid";
import { getDaysUntil, getEditionYear } from "../../../lib/date";
import { gridArtwork, tapeColor } from "../../../lib/gridArtwork";
import { Bingo } from "../../../types";
import { Tape } from "../../ui/Tape";
import { Text } from "../../ui/Text";
import { CardCaption } from "./CardCaption";
import { ProgressBar } from "./ProgressBar";

type Props = {
    bingo: Bingo;
    onPress: (bingo: Bingo) => void;
    /** The photo's background, assigned by the caller from the grid's creation
     * rank (see assignBlockColorsByOrder) rather than computed here,
     * so every screen that lists the same grids agrees on its color. */
    accent: string;
    /** Creation rank among the user's grids: picks the drawing. */
    rank: number;
    /** Which way the card leans: neighbours alternate. */
    leansRight?: boolean;
};

function getDaysText(days: number | null): string | undefined {
    if (days === null || days < 0) return undefined;
    if (days === 0) return "Dernier jour !";
    const plural = days > 1 ? "s" : "";
    return `${days} jour${plural} restant${plural}`;
}

function getKindLabel(bingo: Bingo): string {
    if (isAlphabetGrid(bingo)) {
        return `Abécédaire ${getEditionYear(bingo.valid_from)}`;
    }
    if (bingo.kind === "custom") return "Grille perso";
    return bingo.kind === "thematic"
        ? "Thématique"
        : `Grille annuelle ${getEditionYear(bingo.valid_from)}`;
}

/** A grid as a photo taped on the page, two to a row (see BingoCardGrid). */
export function BingoCard({
    bingo,
    onPress,
    accent,
    rank,
    leansRight = false,
}: Readonly<Props>) {
    const completed = bingo.cells.filter((c) => c.completed).length;
    const total = bingo.grid_size;

    const daysText =
        bingo.valid_until && completed !== total
            ? getDaysText(getDaysUntil(bingo.valid_until))
            : undefined;

    const a11yLabel = [
        getKindLabel(bingo),
        bingo.title,
        `${completed} sur ${total} cases complétées`,
        daysText,
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <TouchableOpacity
            style={[styles.card, leansRight ? styles.right : styles.left]}
            onPress={() => onPress(bingo)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={a11yLabel}
        >
            <View style={[styles.photo, { backgroundColor: accent }]}>
                <Image
                    source={gridArtwork(bingo, rank)}
                    style={styles.artwork}
                    contentFit="contain"
                    cachePolicy="memory"
                    accessible={false}
                />
            </View>
            <Tape color={tapeColor(accent)} style={styles.tape} />

            <Text style={styles.title} numberOfLines={2}>
                {bingo.title}
            </Text>
            <View style={styles.footer}>
                <CardCaption completed={completed} total={total} />
                {daysText && <Text style={styles.days}>{daysText}</Text>}
                <ProgressBar
                    completed={completed}
                    total={total}
                    backgroundColor={Colors.blockLavender}
                    style={styles.progress}
                />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        flex: 1,
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.sm,
        boxShadow: Shadow.paper,
        padding: Spacing.xs,
        paddingBottom: Spacing.sm,
    },
    left: { transform: [{ rotate: "-1.2deg" }] },
    right: { transform: [{ rotate: "1deg" }] },
    photo: {
        height: 92,
        borderRadius: BorderRadius.xs,
        alignItems: "center",
        justifyContent: "center",
    },
    artwork: { width: 84, height: 84 },
    tape: { top: -9, alignSelf: "center" },
    title: {
        fontSize: FontSize.bodyXs,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        marginTop: Spacing.xs,
        textAlign: "center",
    },
    // Pushed down, so that the bars of a row line up whatever the titles.
    footer: { marginTop: "auto", paddingTop: Spacing.xxs },
    days: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
        paddingTop: Spacing.xxs,
        textAlign: "center",
    },
    progress: { marginTop: Spacing.xs },
});
