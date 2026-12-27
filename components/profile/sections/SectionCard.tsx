import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { paperStyles } from "../../ui/paperStyles";
import { Text } from "../../ui/Text";
import {
    Colors,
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
            style={[paperStyles.card, styles.section, inline && styles.inline]}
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
        paddingVertical: Spacing.sm,
        marginBottom: Spacing.md,
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    label: {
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
