import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** Whether the OS "reduce motion" accessibility setting is on, kept in sync live. */
export function useReduceMotion() {
    const [reduceMotion, setReduceMotion] = useState(false);

    useEffect(() => {
        AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
        const sub = AccessibilityInfo.addEventListener(
            "reduceMotionChanged",
            setReduceMotion,
        );
        return () => sub.remove();
    }, []);

    return reduceMotion;
}
