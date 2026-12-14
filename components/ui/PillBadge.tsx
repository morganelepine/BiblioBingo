import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

/**
 * - outline: outlined, on a light block (a grid's kind).
 * - surface: outlined and opaque, laid over a border (LegendCard).
 * - onDark / onLight: a soft tint, on a dark or a light coloured block.
 */
export type PillBadgeTone = "outline" | "surface" | "onDark" | "onLight";

type Props = {
    label: string;
    tone?: PillBadgeTone;
    /** Announced as a heading when the badge titles its block. */
    header?: boolean;
    /** Placement only (margins, alignment): the parent owns the layout. */
    style?: ViewStyle;
};

/** Small uppercase label, e.g. a card's kind. */
export function PillBadge({
    label,
    tone = "outline",
    header = false,
    style,
}: Readonly<Props>) {
    return (
        <View style={[styles.badge, TONES[tone].badge, style]}>
            <Text
                style={[styles.text, TONES[tone].text]}
                accessibilityRole={header ? "header" : undefined}
            >
                {label}
            </Text>
        </View>
    );
}

const outlined = { borderWidth: 1, borderColor: Colors.primary };

const TONES = {
    outline: StyleSheet.create({
        badge: { ...outlined, backgroundColor: Colors.tintOnDark },
        text: { color: Colors.primary },
    }),
    surface: StyleSheet.create({
        badge: { ...outlined, backgroundColor: Colors.canvas },
        text: { color: Colors.primary },
    }),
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
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
});
