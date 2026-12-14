import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

type Props = {
    label: string;
    /** Announced as a heading when the badge titles its block. */
    header?: boolean;
    style?: ViewStyle;
};

/** Small outlined uppercase label, e.g. a card's kind. */
export function PillBadge({ label, header = false, style }: Readonly<Props>) {
    return (
        <View style={[styles.badge, style]}>
            <Text
                style={styles.text}
                accessibilityRole={header ? "header" : undefined}
            >
                {label}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        backgroundColor: "rgba(255,255,255,0.15)",
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 3,
        alignSelf: "flex-start",
        borderWidth: 1,
        borderColor: Colors.primary,
    },
    text: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.primary,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
});
