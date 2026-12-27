import { StyleSheet, View, type ViewStyle } from "react-native";
import { Text } from "./Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

/** A soft tint, on a dark or a light coloured block. */
export type PillBadgeTone = "onDark" | "onLight";

type Props = {
    label: string;
    tone: PillBadgeTone;
    /** Placement only (margins, alignment): the parent owns the layout. */
    style?: ViewStyle;
};

/** Small uppercase label, e.g. a card's kind. */
export function PillBadge({
    label,
    tone,
    style,
}: Readonly<Props>) {
    return (
        <View style={[styles.badge, TONES[tone].badge, style]}>
            <Text style={[styles.text, TONES[tone].text]}>{label}</Text>
        </View>
    );
}

const TONES = {
    onDark: StyleSheet.create({
        badge: { backgroundColor: Colors.tintOnDark },
        text: { color: Colors.inverseInk },
    }),
    onLight: StyleSheet.create({
        badge: { backgroundColor: Colors.tintOnLight },
        text: { color: Colors.ink },
    }),
} satisfies Record<PillBadgeTone, unknown>;

/** The usual placement: on its own line above a card's title. */
export const pillBadgeStyles = StyleSheet.create({
    leading: { alignSelf: "flex-start", marginBottom: Spacing.sm },
});

const styles = StyleSheet.create({
    badge: {
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 3,
    },
    text: {
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
});
