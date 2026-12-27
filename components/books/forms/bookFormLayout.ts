import { StyleSheet } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";

// Shared by LogCellModal (a grid cell's book) and AddUserBookModal (a user_books entry).
export const bookFormStyles = StyleSheet.create({
    content: {
        paddingHorizontal: Spacing.lg,
        gap: Spacing.xxs,
        paddingBottom: Spacing.xl,
    },
    title: {
        fontSize: FontSize.bodyLg,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        marginBottom: Spacing.xs,
    },
    toggleManual: {
        alignSelf: "flex-start",
        marginTop: Spacing.xs,
    },
    toggleManualText: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSubtle,
    },
    fieldLabel: {
        fontSize: FontSize.bodyXs,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.6,
        marginTop: Spacing.sm,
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
    noteInput: {
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm + 2,
        fontSize: FontSize.bodySm,
        color: Colors.ink,
        minHeight: 80,
    },
    dateButton: {
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm + 2,
    },
    dateButtonText: {
        fontSize: FontSize.body,
        color: Colors.ink,
    },
    picker: {
        height: 180,
        marginTop: Spacing.xs,
    },
});
