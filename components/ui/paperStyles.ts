import { StyleSheet } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Shadow,
    Spacing,
} from "../../constants/theme";

export const paperStyles = StyleSheet.create({
    /** A sheet of white paper laid on the screen (see PaperCard). */
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.sm,
        boxShadow: Shadow.paper,
        padding: Spacing.md,
    },
    /** The title of a sheet, or of a group of them. */
    title: {
        fontSize: FontSize.bodyXs,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
});
