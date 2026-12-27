import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    TouchableOpacity,
    type ViewStyle,
} from "react-native";
import { Tape } from "./Tape";
import { Text } from "./Text";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";

type Props = {
    label: string;
    accessibilityLabel?: string;
    onPress: () => void;
    color?: string;
    /** A plus sign unless told otherwise; null for none. */
    icon?: ComponentProps<typeof Ionicons>["name"] | null;
    /** Spins and stops answering while a form is sent. */
    pending?: boolean;
    /** Shorter and thinner, above a list it should not outweigh. */
    compact?: boolean;
    /** Placement only (margins). */
    style?: ViewStyle;
};

/** A long strip of tape: the "add" buttons and signing in. */
export function TapeButton({
    label,
    accessibilityLabel,
    onPress,
    color = Colors.blockSalmon,
    icon = "add-outline",
    pending = false,
    compact = false,
    style,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={[styles.button, compact && styles.compact, style]}
            onPress={onPress}
            disabled={pending}
            hitSlop={compact ? Spacing.xs : undefined}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ busy: pending, disabled: pending }}
        >
            <Tape color={color} stripes={compact ? 12 : 16} fill />
            {pending ? (
                <ActivityIndicator color={Colors.ink} />
            ) : (
                <>
                    {icon && (
                        <Ionicons
                            name={icon}
                            size={compact ? 16 : 20}
                            color={Colors.ink}
                        />
                    )}
                    <Text style={[styles.label, compact && styles.labelCompact]}>
                        {label}
                    </Text>
                </>
            )}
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
    label: {
        flexShrink: 1,
        fontFamily: FontFamily.heading,
        fontSize: FontSize.button,
        color: Colors.ink,
        textAlign: "center",
    },
    labelCompact: { fontSize: FontSize.bodyXs },
});
