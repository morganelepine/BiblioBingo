import type { ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { Text } from "../../ui/Text";

type Props = {
    title: string;
    description: string;
    /** The word on the right, naming what a tap does. */
    action: string;
    accessibilityLabel: string;
    onPress: () => void;
    isPending: boolean;
    /** Drawn on the left. */
    children?: ReactNode;
};

/** Above a closed grid: why it is closed, and a way to open it again. */
export function GridBanner({
    title,
    description,
    action,
    accessibilityLabel,
    onPress,
    isPending,
    children,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={styles.banner}
            onPress={onPress}
            disabled={isPending}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled: isPending, busy: isPending }}
        >
            {children}
            <View style={styles.texts}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.description}>{description}</Text>
            </View>
            <Text style={styles.action}>{action}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    banner: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.md,
        marginHorizontal: Spacing.md,
        marginBottom: Spacing.md,
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.md,
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.sm,
    },
    texts: { flex: 1, gap: Spacing.xxs },
    title: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    description: { fontSize: FontSize.bodyXs, color: Colors.inkSubtle },
    action: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
});
