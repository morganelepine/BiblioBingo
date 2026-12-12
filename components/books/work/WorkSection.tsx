import { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";

type Props = {
    eyebrow: string;
    children: ReactNode;
};

export function WorkSection({ eyebrow, children }: Readonly<Props>) {
    return (
        <View style={styles.section}>
            <Text style={styles.eyebrow} accessibilityRole="header">
                {eyebrow}
            </Text>
            {children}
        </View>
    );
}

export const workTextStyles = StyleSheet.create({
    body: {
        fontSize: FontSize.bodySm,
        lineHeight: 24,
        color: Colors.ink,
    },
    muted: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
    },
    caption: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
});

const styles = StyleSheet.create({
    section: {
        gap: Spacing.sm,
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.hairline,
        marginTop: Spacing.sm,
    },
    eyebrow: { ...workTextStyles.caption, fontSize: FontSize.bodySm },
});
