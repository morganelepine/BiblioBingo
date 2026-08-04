import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";

interface Props {
    label?: string;
    accessibilityLabel: string;
    inline?: boolean;
    children: ReactNode;
}

export function SectionCard({
    label,
    accessibilityLabel,
    inline = false,
    children,
}: Readonly<Props>) {
    return (
        <View
            style={[styles.section, inline && styles.inline]}
            accessibilityLabel={accessibilityLabel}
        >
            {label && (
                <Text style={[styles.label, inline && styles.inlineLabel]}>
                    {label}
                </Text>
            )}
            {children}
        </View>
    );
}

export const sectionRowStyle = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    value: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
});

const styles = StyleSheet.create({
    section: {
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.md,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.hairline,
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    label: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        marginBottom: Spacing.xs,
    },
    inlineLabel: {
        marginBottom: 0,
    },
});
