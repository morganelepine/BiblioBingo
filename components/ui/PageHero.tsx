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
import { useSeason } from "../../lib/season";

const LOGO = require("../../assets/logo-white.png");
const CHRISTMAS_LOGO = require("../../assets/seasonal/logo-white-christmas.png");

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
    const isChristmas = useSeason() === "christmas";

    return (
        <View style={[styles.hero, { backgroundColor: color }]}>
            <Image
                source={isChristmas ? CHRISTMAS_LOGO : LOGO}
                style={isChristmas ? styles.logoChristmas : styles.logo}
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
    logoChristmas: {
        position: "absolute",
        top: Spacing.sm,
        right: Spacing.xs,
        width: 46,
        height: 69,
    },
});
