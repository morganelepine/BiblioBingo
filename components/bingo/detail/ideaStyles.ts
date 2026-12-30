import { StyleSheet } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../../constants/theme";

/** Shared by the blocks that give ideas for an empty cell. */
export const ideaStyles = StyleSheet.create({
    title: {
        fontSize: FontSize.bodySm,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    tile: {
        alignItems: "center",
        gap: Spacing.xxs,
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.xs,
    },
});
