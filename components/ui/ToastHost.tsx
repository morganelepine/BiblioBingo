import { useEffect, useState } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "./Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { AppToastState, subscribeAppToast } from "../../lib/appToast";

export function ToastHost() {
    const [state, setState] = useState<AppToastState>(null);
    const insets = useSafeAreaInsets();

    /** Subscribes to toast state changes and updates the local state accordingly. */
    useEffect(() => subscribeAppToast(setState), []);

    // Screen readers don't read a view that merely appears.
    useEffect(() => {
        if (state) AccessibilityInfo.announceForAccessibility(state.message);
    }, [state]);

    if (!state) return null;

    return (
        <View
            pointerEvents="none"
            style={[styles.container, { top: insets.top + Spacing.xxs }]}
        >
            <View style={styles.toast} accessibilityRole="alert">
                <Text style={styles.message} numberOfLines={2}>
                    {state.message}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        left: 0,
        right: 0,
        alignItems: "center",
        paddingHorizontal: Spacing.xl,
    },
    toast: {
        maxWidth: 340,
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.md,
    },
    message: {
        flexShrink: 1,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.inverseInk,
        textAlign: "center",
    },
});
