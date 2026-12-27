import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import {
    type AccessibilityRole,
    type AccessibilityState,
    StyleSheet,
    TouchableOpacity,
} from "react-native";
import { Text } from "./Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

type Props = {
    label: string;
    onPress: () => void;
    variant?: "filled" | "outline";
    icon?: ComponentProps<typeof Ionicons>["name"];
    disabled?: boolean;
    accessibilityLabel?: string;
    accessibilityRole?: AccessibilityRole;
    accessibilityState?: AccessibilityState;
};

/** Compact pill CTA, filled or outlined. */
export function PillButton({
    label,
    onPress,
    variant = "filled",
    icon,
    disabled = false,
    accessibilityLabel,
    accessibilityRole = "button",
    accessibilityState,
}: Readonly<Props>) {
    const filled = variant === "filled";
    const color = filled ? Colors.onPrimary : Colors.ink;
    return (
        <TouchableOpacity
            style={[styles.pill, filled ? styles.filled : styles.outline]}
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.7}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ disabled, ...accessibilityState }}
        >
            {icon && (
                <Ionicons
                    name={icon}
                    size={16}
                    color={color}
                    accessible={false}
                />
            )}
            <Text style={[styles.label, { color }]}>{label}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    pill: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.xxs,
        borderRadius: BorderRadius.pill,
        borderWidth: 1,
        borderColor: Colors.ink,
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.md,
    },
    filled: { backgroundColor: Colors.primary },
    outline: { backgroundColor: "transparent" },
    label: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
    },
});
