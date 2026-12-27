import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { BorderRadius, Colors, FontSize, Spacing } from "../../constants/theme";

const SIZE = 70;
// Still above the 44 pt touch target with its hit slop.
const COMPACT_SIZE = 40;

type Props = {
    label: string;
    icon: ComponentProps<typeof Ionicons>["name"];
    onPress: () => void;
    accessibilityLabel: string;
    filled?: boolean;
    /** Icon only, for the home row; the label is still read out. */
    compact?: boolean;
};

/** A big round button of the full-screen timer, its label underneath. */
export function TimerButton({
    label,
    icon,
    onPress,
    accessibilityLabel,
    filled = false,
    compact = false,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={[styles.button, !compact && styles.column]}
            onPress={onPress}
            activeOpacity={0.7}
            hitSlop={compact ? Spacing.xxs : undefined}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
        >
            <View
                style={[
                    styles.circle,
                    compact && styles.compactCircle,
                    filled ? styles.filled : styles.outline,
                    compact && !filled && styles.compactOutline,
                ]}
            >
                <Ionicons
                    name={icon}
                    size={compact ? 18 : 32}
                    color={filled ? Colors.onPrimary : Colors.ink}
                    accessible={false}
                />
            </View>
            {compact ? null : <Text style={styles.label}>{label}</Text>}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: { alignItems: "center", gap: Spacing.xs },
    // Same width whatever the label: "Pause" turning into "Reprendre" must not
    // shift the button next to it.
    column: { width: SIZE + Spacing.xxl },
    circle: {
        width: SIZE,
        height: SIZE,
        borderRadius: BorderRadius.pill,
        alignItems: "center",
        justifyContent: "center",
    },
    compactCircle: { width: COMPACT_SIZE, height: COMPACT_SIZE },
    filled: { backgroundColor: Colors.primary },
    outline: { borderWidth: 2, borderColor: Colors.ink },
    compactOutline: { borderWidth: 1 },
    label: {
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.6,
    },
});
