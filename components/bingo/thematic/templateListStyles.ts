import { StyleSheet } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";

// Shared by card modals.
export const templateListStyles = StyleSheet.create({
    header: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.sm,
        gap: Spacing.sm,
    },
    heading: {
        fontSize: FontSize.bodyXl,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    subheading: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        letterSpacing: 0.4,
        textTransform: "uppercase",
        textAlign: "center",
        paddingTop: Spacing.xs,
        paddingBottom: Spacing.sm,
    },
    loader: {
        paddingVertical: Spacing.xxl,
        alignItems: "center",
    },
    list: {
        maxHeight: 480,
    },
    listContent: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.lg,
        gap: Spacing.sm,
    },
    section: {
        gap: Spacing.sm,
        paddingBottom: Spacing.sm,
    },
    sectionTitle: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    emptyHint: {
        fontSize: FontSize.bodySm,
        color: Colors.inkFaint,
        textAlign: "center",
        paddingVertical: Spacing.xxl,
        paddingHorizontal: Spacing.lg,
    },
});
