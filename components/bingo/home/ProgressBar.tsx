import { StyleSheet, View, ViewStyle } from "react-native";
import { BorderRadius, Colors, Spacing } from "../../../constants/theme";

type Props = {
    completed: number;
    total: number;
    color?: string;
    backgroundColor?: string;
    height?: number;
    style?: ViewStyle;
    accessibilityLabel?: string;
};

export function ProgressBar({
    completed,
    total,
    color = Colors.primary,
    backgroundColor,
    height = 8,
    style,
    accessibilityLabel,
}: Readonly<Props>) {
    const progress = total > 0 ? completed / total : 0;
    const defaultLabel = `${completed} sur ${total} cases complétées`;

    return (
        <View
            style={[
                styles.trackBg,
                { height },
                backgroundColor && { backgroundColor },
                style,
            ]}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={accessibilityLabel ?? defaultLabel}
        >
            <View
                style={[
                    styles.trackFill,
                    { flex: progress, backgroundColor: color },
                ]}
            />
            <View style={{ flex: 1 - progress }} />
        </View>
    );
}

const styles = StyleSheet.create({
    trackBg: {
        flexDirection: "row",
        borderRadius: BorderRadius.full,
        backgroundColor: "rgba(0,0,0,0.12)",
        overflow: "hidden",
    },
    trackFill: {
        borderRadius: BorderRadius.full,
    },
});

/** The gap a bingo card leaves above its bar. */
export const progressBarStyles = StyleSheet.create({
    inCard: { marginTop: Spacing.md },
});
