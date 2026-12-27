import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, type ViewStyle } from "react-native";
import { Tape } from "./Tape";
import { Text } from "./Text";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";

type Props = {
    label: string;
    accessibilityLabel?: string;
    onPress: () => void;
    color?: string;
    /** Shorter and thinner, above a list it should not outweigh. */
    compact?: boolean;
    /** Placement only (margins). */
    style?: ViewStyle;
};

/** "Add" button: a long strip of tape, waiting for something to hold. */
export function TapeButton({
    label,
    accessibilityLabel,
    onPress,
    color = Colors.blockPink,
    compact = false,
    style,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={[styles.button, compact && styles.compact, style]}
            onPress={onPress}
            hitSlop={compact ? Spacing.xs : undefined}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
        >
            <Tape
                color={color}
                stripes={compact ? 12 : 16}
                style={styles.tape}
            />
            <Ionicons
                name="add-outline"
                size={compact ? 16 : 20}
                color={Colors.ink}
            />
            <Text style={[styles.label, compact && styles.labelCompact]}>
                {label}
            </Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        flexDirection: "row",
        alignSelf: "center",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.xs,
        minHeight: 48,
        minWidth: "75%",
        paddingHorizontal: Spacing.md,
        transform: [{ rotate: "-1.5deg" }],
    },
    compact: { minHeight: 32, minWidth: 0, gap: Spacing.xxs },
    // Fills the button, whatever the length of its label.
    tape: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        width: "auto",
        height: "auto",
    },
    label: {
        flexShrink: 1,
        fontFamily: FontFamily.heading,
        fontSize: FontSize.button,
        color: Colors.ink,
        textAlign: "center",
    },
    labelCompact: { fontSize: FontSize.bodyXs },
});
