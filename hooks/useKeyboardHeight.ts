import { useEffect, useRef } from "react";
import { Animated, Keyboard, KeyboardEvent, Platform } from "react-native";

/**
 * Animated keyboard height, driven directly by keyboard show/hide events
 * instead of `KeyboardAvoidingView`. `KeyboardAvoidingView`'s "padding"
 * behavior derives the padding to apply from the wrapped view's *measured*
 * frame — which goes stale when that view's own height changes during the
 * show/hide transition (e.g. a bottom sheet that grows as the keyboard
 * appears), leaving a residual gap after the keyboard is dismissed (see
 * ModalSheet). Resolving to exactly 0 on the hide event sidesteps that.
 */
export function useKeyboardHeight() {
    const height = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const showEvent =
            Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
        const hideEvent =
            Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

        function animateTo(value: number, duration?: number) {
            Animated.timing(height, {
                toValue: value,
                duration: duration || 220,
                useNativeDriver: false,
            }).start();
        }

        const showSub = Keyboard.addListener(showEvent, (e: KeyboardEvent) =>
            animateTo(e.endCoordinates.height, e.duration),
        );
        const hideSub = Keyboard.addListener(hideEvent, (e: KeyboardEvent) =>
            animateTo(0, e.duration),
        );

        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, [height]);

    return height;
}
