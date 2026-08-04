import { Image } from "expo-image";
import { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

type Props = {
    color: string;
    eyebrow?: string;
    title: string;
    children?: ReactNode;
    footer?: ReactNode;
};

export function PageHero({
    color,
    eyebrow,
    title,
    children,
    footer,
}: Readonly<Props>) {
    return (
        <View style={[styles.hero, { backgroundColor: color }]}>
            <Image
                source={require("../../assets/logo-white.png")}
                style={styles.logo}
                contentFit="contain"
                cachePolicy="memory"
                accessible={false}
            />
            {children}
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            <Text style={styles.title}>{title}</Text>
            {footer}
        </View>
    );
}

const styles = StyleSheet.create({
    hero: {
        borderRadius: BorderRadius.lg,
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.lg,
        marginBottom: Spacing.md,
    },
    eyebrow: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
        textTransform: "uppercase",
        letterSpacing: 0.6,
        marginBottom: Spacing.sm,
        paddingLeft: Spacing.xxs,
    },
    title: {
        fontSize: FontSize.displayMd,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        letterSpacing: -2,
        lineHeight: 54,
    },
    logo: {
        position: "absolute",
        top: Spacing.md,
        right: Spacing.md,
        width: 36,
        height: 36,
    },
});
