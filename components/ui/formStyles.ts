import { StyleSheet } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

export const formStyles = StyleSheet.create({
    fieldLabel: {
        fontSize: FontSize.bodyXs,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.6,
        marginTop: Spacing.xs,
    },
    input: {
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm + 2,
        fontSize: FontSize.body,
        color: Colors.ink,
    },
    underlineInput: {
        fontSize: FontSize.bodySm,
        color: Colors.ink,
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairline,
        paddingVertical: Spacing.xs,
        marginBottom: Spacing.sm,
    },
    button: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        alignItems: "center" as const,
        marginTop: Spacing.sm,
    },
    buttonText: {
        color: Colors.onPrimary,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        letterSpacing: -0.2,
    },
    link: {
        alignItems: "center" as const,
        paddingTop: Spacing.sm,
    },
    sheetTitle: {
        fontSize: FontSize.bodyLg,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        marginBottom: Spacing.xs,
    },
    linkText: {
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
        textTransform: "uppercase" as const,
        letterSpacing: 0.4,
        textAlign: "center" as const,
    },
    formError: {
        fontSize: FontSize.caption,
        color: Colors.semanticError,
        textTransform: "uppercase" as const,
        letterSpacing: 0.4,
        textAlign: "center" as const,
    },
    formSuccess: {
        fontSize: FontSize.caption,
        color: Colors.semanticSuccess,
        textTransform: "uppercase" as const,
        letterSpacing: 0.4,
        textAlign: "center" as const,
    },
});
