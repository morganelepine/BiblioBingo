import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../constants/theme";

type Props = ComponentProps<typeof SafeAreaView>;

/** A screen's root: safe area on the app's paper background. */
export function Screen({ style, ...props }: Readonly<Props>) {
    return <SafeAreaView {...props} style={[styles.screen, style]} />;
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Colors.paper },
});
