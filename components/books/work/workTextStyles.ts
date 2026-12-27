import { StyleSheet } from "react-native";
import { Colors, FontSize } from "../../../constants/theme";

export const workTextStyles = StyleSheet.create({
    body: {
        fontSize: FontSize.bodySm,
        lineHeight: 24,
        color: Colors.ink,
    },
    muted: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
    },
    caption: {
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
});
