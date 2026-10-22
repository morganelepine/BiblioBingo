import { useEffect, useMemo } from "react";
import {
    Animated,
    Easing,
    StyleSheet,
    useWindowDimensions,
    View,
} from "react-native";
import { Colors } from "../../constants/theme";
import { useReduceMotion } from "../../hooks/useReduceMotion";
import { useSeason } from "../../lib/season";

const FLAKE_COUNT = 120;

type Flake = {
    x: number;
    size: number;
    opacity: number;
    sway: number;
    duration: number;
    progress: Animated.Value;
    // Where the flake is in its fall (0 → 1): `progress` shifted by a random
    // offset, so the snow is already spread over the screen on the first frame.
    fall: Animated.AnimatedInterpolation<number>;
};

function makeFlakes(width: number): Flake[] {
    return Array.from({ length: FLAKE_COUNT }, () => {
        const progress = new Animated.Value(0);
        return {
            x: Math.random() * width,
            size: 4 + Math.random() * 4,
            opacity: 0.35 + Math.random() * 0.8,
            sway: 6 + Math.random() * 14,
            duration: 7000 + Math.random() * 6000,
            progress,
            fall: Animated.modulo(Animated.add(progress, Math.random()), 1),
        };
    });
}

/** Decorative falling snow over the whole app, shown only during the Christmas season. */
export function SnowOverlay() {
    const reduceMotion = useReduceMotion();
    const season = useSeason();

    if (season !== "christmas" || reduceMotion) return null;

    return <Snow />;
}

function Snow() {
    const { width, height } = useWindowDimensions();
    const flakes = useMemo(() => makeFlakes(width), [width]);

    useEffect(() => {
        const animation = Animated.parallel(
            flakes.map((flake) =>
                Animated.loop(
                    Animated.timing(flake.progress, {
                        toValue: 1,
                        duration: flake.duration,
                        easing: Easing.linear,
                        useNativeDriver: true,
                    }),
                ),
            ),
        );
        animation.start();
        return () => animation.stop();
    }, [flakes]);

    return (
        <View
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
        >
            {flakes.map((flake, i) => (
                <Animated.View
                    key={i}
                    style={[
                        styles.flake,
                        {
                            left: flake.x,
                            width: flake.size,
                            height: flake.size,
                            borderRadius: flake.size / 2,
                            opacity: flake.opacity,
                            transform: [
                                {
                                    translateY: flake.fall.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [-flake.size, height],
                                    }),
                                },
                                {
                                    translateX: flake.fall.interpolate({
                                        inputRange: [0, 0.25, 0.5, 0.75, 1],
                                        outputRange: [
                                            0,
                                            flake.sway,
                                            0,
                                            -flake.sway,
                                            0,
                                        ],
                                    }),
                                },
                            ],
                        },
                    ]}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    flake: { position: "absolute", top: 0, backgroundColor: Colors.onPrimary },
});
