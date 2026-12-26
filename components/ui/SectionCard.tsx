import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";

type Props = {
    label: string | ReactNode;
    children: ReactNode;
    /** In the top right corner, level with the title. */
    action?: ReactNode;
};

/** Grey-bordered block with its title centred on top (stats, book page). */
export function SectionCard({ label, children, action }: Readonly<Props>) {
    return (
        <View style={styles.card}>
            {typeof label === "string" ? (
                <Text style={styles.title} accessibilityRole="header">
                    {label}
                </Text>
            ) : (
                label
            )}
            {action ? <View style={styles.action}>{action}</View> : null}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
        gap: Spacing.sm,
    },
    title: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        textAlign: "center",
        marginBottom: Spacing.xs,
    },
    action: { position: "absolute", top: Spacing.sm, right: Spacing.sm },
});
