import { StyleSheet } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";

export const bookDetailStyles = StyleSheet.create({
    hero: {
        backgroundColor: Colors.blockPowder,
        marginHorizontal: Spacing.lg,
        padding: Spacing.md,
        gap: Spacing.sm,
        borderRadius: BorderRadius.lg,
        alignItems: "center",
    },
    heroTitle: {
        textAlign: "center",
        fontSize: FontSize.headline,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    body: { padding: Spacing.lg, gap: Spacing.md },
    separator: {
        height: 1,
        backgroundColor: Colors.hairline,
        marginTop: Spacing.xs,
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: Spacing.lg,
    },
    actionButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xxs,
        opacity: 0.6,
    },
    actionButtonText: {
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    deleteText: {
        color: Colors.textBrick,
    },
});
