import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { BorderRadius, Colors, FontSize, Spacing } from "../../constants/theme";

type Props = {
    message: string;
    actionLabel?: string;
    onAction?: () => void;
};

export function EmptyState({
    message,
    actionLabel,
    onAction,
}: Readonly<Props>) {
    return (
        <View style={styles.container}>
            <Text style={styles.message}>{message}</Text>
            {actionLabel && onAction && (
                <TouchableOpacity
                    style={styles.button}
                    onPress={onAction}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={actionLabel}
                >
                    <Text style={styles.buttonText}>{actionLabel}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        padding: Spacing.md,
        gap: Spacing.md,
    },
    message: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textAlign: "center",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        marginTop: Spacing.xs,
    },
    button: {
        backgroundColor: Colors.ink,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
    },
    buttonText: {
        fontSize: FontSize.button,
        color: Colors.onPrimary,
        letterSpacing: 0.5,
        textTransform: "uppercase",
    },
});
