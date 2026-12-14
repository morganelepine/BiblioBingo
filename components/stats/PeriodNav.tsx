import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, FontFamily, Spacing } from "../../constants/theme";

type Props = {
    title: string;
    previousLabel: string;
    nextLabel: string;
    onPrevious: () => void;
    onNext: () => void;
    canGoToPrevious: boolean;
    canGoToNext: boolean;
};

/** A stats block's title, between arrows to the previous and next period. */
export function PeriodNav({
    title,
    previousLabel,
    nextLabel,
    onPrevious,
    onNext,
    canGoToPrevious,
    canGoToNext,
}: Readonly<Props>) {
    return (
        <View style={styles.header}>
            <TouchableOpacity
                onPress={onPrevious}
                disabled={!canGoToPrevious}
                accessibilityRole="button"
                accessibilityLabel={previousLabel}
                accessibilityState={{ disabled: !canGoToPrevious }}
            >
                <Ionicons
                    name="chevron-back"
                    size={16}
                    color={canGoToPrevious ? Colors.ink : Colors.hairline}
                />
            </TouchableOpacity>
            <Text style={styles.title} accessibilityRole="header">
                {title}
            </Text>
            <TouchableOpacity
                onPress={onNext}
                disabled={!canGoToNext}
                accessibilityRole="button"
                accessibilityLabel={nextLabel}
                accessibilityState={{ disabled: !canGoToNext }}
            >
                <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={canGoToNext ? Colors.ink : Colors.hairline}
                />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.md,
    },
    title: {
        fontFamily: FontFamily.mono,
        fontSize: 13,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        textAlign: "center",
        marginBottom: Spacing.micro,
    },
});
