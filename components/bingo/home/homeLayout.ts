import { StyleSheet } from "react-native";
import { Spacing } from "../../../constants/theme";

/** The home screen's column, signed in or not. */
export const homeStyles = StyleSheet.create({
    scroll: {
        paddingBottom: Spacing.md,
        paddingHorizontal: Spacing.md,
        gap: Spacing.lg,
        flexGrow: 1,
    },
    // At the bottom of the screen, or below the grids when there is no room left.
    bottom: { marginTop: "auto" },
});
