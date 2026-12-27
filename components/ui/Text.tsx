import type { ComponentProps } from "react";
import { StyleSheet, Text as RNText } from "react-native";
import { Colors } from "../../constants/theme";
import { bodyFont } from "../../lib/bodyFont";

type Props = ComponentProps<typeof RNText>;

/**
 * The app's text: use it instead of React Native's, which ignores our fonts.
 * Nested in another one, it doesn't inherit its color nor its weight.
 */
export function Text({ style, ...props }: Readonly<Props>) {
    return <RNText {...props} style={[styles.text, style, bodyFont(style)]} />;
}

const styles = StyleSheet.create({
    text: { color: Colors.ink },
});
