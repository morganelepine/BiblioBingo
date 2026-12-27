import { StyleSheet, View, type ViewProps } from "react-native";
import { BorderRadius, Colors, Shadow, Spacing } from "../../constants/theme";

/** A sheet of white paper laid on the screen. */
export function PaperCard({ style, ...props }: Readonly<ViewProps>) {
    return <View {...props} style={[styles.card, style]} />;
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.sm,
        boxShadow: Shadow.paper,
        padding: Spacing.md,
    },
});
