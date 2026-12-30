import { useEffect, useRef } from "react";
import {
    AccessibilityInfo,
    Animated,
    Easing,
    Platform,
    StyleSheet,
    View,
} from "react-native";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { getThemeColor } from "../../../lib/bingo";
import { SwapTheme } from "../../../types";
import { Text } from "../../ui/Text";

const SPIN_MS = 1200;

type Props = {
    /** From the theme drawn to the one it takes over from: it spins downwards. */
    reel: SwapTheme[];
    /** The height of one theme, and of the window showing the reel. */
    height: number;
    still: boolean;
    onSettled: () => void;
};

/** A slot machine's reel, slowing down until it stops on the theme drawn.
 * Give it that theme's id as `key`: each draw is a new reel. */
export function ThemeReel({ reel, height, still, onSettled }: Readonly<Props>) {
    const [{ label }] = reel;
    const offset = useRef(
        new Animated.Value(still ? 0 : -(reel.length - 1) * height),
    ).current;

    // Once per reel: `key` starts a new one.
    useEffect(() => {
        function settle() {
            onSettled();
            // iOS has no live regions.
            if (Platform.OS === "ios") {
                AccessibilityInfo.announceForAccessibility(label);
            }
        }
        if (still) {
            settle();
            return;
        }
        const spin = Animated.timing(offset, {
            toValue: 0,
            duration: SPIN_MS,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        });
        spin.start(({ finished }) => {
            if (finished) settle();
        });
        return () => spin.stop();
    }, []);

    return (
        <Animated.View
            style={{ transform: [{ translateY: offset }] }}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
        >
            {reel.map((theme, index) => (
                <View
                    key={index}
                    style={[
                        styles.theme,
                        { height, backgroundColor: getThemeColor(theme) },
                    ]}
                >
                    <Text
                        style={styles.label}
                        numberOfLines={3}
                        adjustsFontSizeToFit
                    >
                        {theme.label}
                    </Text>
                </View>
            ))}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    theme: { justifyContent: "center", paddingHorizontal: Spacing.md },
    label: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
});
