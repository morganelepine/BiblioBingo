import { StyleSheet, type StyleProp, type TextStyle } from "react-native";
import { FontFamily } from "../constants/theme";

const REGULAR = { fontFamily: FontFamily.body, fontWeight: "normal" } as const;
const BOLD = { fontFamily: FontFamily.bodyBold, fontWeight: "normal" } as const;

/**
 * The body font standing for a style's weight. The weight itself is reset:
 * left on a bold file, Android would thicken it again. A style with its own
 * family (headings) is left alone.
 */
export function bodyFont(style: StyleProp<TextStyle>): TextStyle | undefined {
    const { fontFamily, fontWeight } = StyleSheet.flatten(style) ?? {};
    if (fontFamily) return undefined;
    return fontWeight === "bold" || Number(fontWeight) >= 600 ? BOLD : REGULAR;
}
