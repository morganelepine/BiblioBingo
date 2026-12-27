import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Text";
import { BorderRadius, Colors, FontSize, Spacing } from "../../constants/theme";

type Props = {
    message: string;
    onRetry?: () => void;
};

export function ErrorState({ message, onRetry }: Readonly<Props>) {
    return (
        <View style={styles.container}>
            <Text style={styles.message} accessibilityRole="alert">
                {message}
            </Text>
            {onRetry && (
                <TouchableOpacity
                    style={styles.button}
                    onPress={onRetry}
                    accessibilityRole="button"
                    accessibilityLabel="Réessayer"
                >
                    <Text style={styles.buttonText}>Réessayer</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: Spacing.xl,
        gap: Spacing.md,
    },
    message: {
        fontSize: FontSize.bodySm,
        textAlign: "center",
    },
    button: {
        backgroundColor: Colors.ink,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
    },
    buttonText: {
        fontSize: FontSize.bodyXs,
        color: Colors.onPrimary,
        letterSpacing: 0.5,
        textTransform: "uppercase",
    },
});
