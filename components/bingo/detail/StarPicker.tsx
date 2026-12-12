import { Ionicons } from "@expo/vector-icons";
import {
    AccessibilityActionEvent,
    GestureResponderEvent,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { Colors, Spacing } from "../../../constants/theme";

const STAR_SIZE = 28;

export function StarPicker({
    value,
    onChange,
}: Readonly<{ value: number; onChange: (v: number) => void }>) {
    const clamp = (v: number) => Math.min(5, Math.max(0.5, v));

    const handlePress = (n: number, e: GestureResponderEvent) => {
        const isLeftHalf = e.nativeEvent.locationX < STAR_SIZE / 2;
        onChange(isLeftHalf ? n - 0.5 : n);
    };

    const handleAccessibilityAction = (e: AccessibilityActionEvent) => {
        if (e.nativeEvent.actionName === "increment") {
            onChange(clamp(value + 0.5));
        } else if (e.nativeEvent.actionName === "decrement") {
            onChange(clamp(value - 0.5));
        }
    };

    return (
        <View
            style={styles.stars}
            accessibilityRole="adjustable"
            accessibilityLabel="Note du livre"
            accessibilityValue={{
                min: 1,
                max: 10,
                now: Math.round((value || 0.5) * 2),
            }}
            accessibilityActions={[
                { name: "increment", label: "Augmenter la note" },
                { name: "decrement", label: "Diminuer la note" },
            ]}
            onAccessibilityAction={handleAccessibilityAction}
        >
            {[1, 2, 3, 4, 5].map((n) => {
                const filled = n <= value;
                const half = !filled && n - 0.5 === value;
                let iconName: "heart" | "heart-half" | "heart-outline" =
                    "heart-outline";
                if (filled) iconName = "heart";
                else if (half) iconName = "heart-half";
                return (
                    <TouchableOpacity
                        key={n}
                        onPress={(e) => handlePress(n, e)}
                        hitSlop={8}
                        style={styles.star}
                        accessible={false}
                    >
                        <Ionicons
                            name={iconName}
                            size={STAR_SIZE}
                            color={
                                filled || half
                                    ? Colors.accentMagenta
                                    : Colors.hairline
                            }
                        />
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    stars: {
        flexDirection: "row",
        gap: Spacing.xxs,
    },
    star: {
        width: STAR_SIZE,
    },
});
