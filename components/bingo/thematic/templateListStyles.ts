import { StyleSheet } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";

// Shared by AddGridModal (all thematic templates), PlayLateCardModal (expired grids, reopened via a "late" card),
// and PlayGridCardModal (coming_soon templates only, unlocked via a "grid" card).
export const templateListStyles = StyleSheet.create({
    header: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.sm,
        gap: Spacing.sm,
    },
    heading: {
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    subheading: {
        fontFamily: FontFamily.mono,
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
    emptyHint: {
        fontSize: FontSize.bodySm,
        color: Colors.inkFaint,
        textAlign: "center",
        paddingVertical: Spacing.xxl,
        paddingHorizontal: Spacing.lg,
    },
});
