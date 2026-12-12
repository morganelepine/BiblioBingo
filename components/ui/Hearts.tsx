import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { Colors, Spacing } from "../../constants/theme";

type Props = {
    rating?: number;
    size?: "sm" | "lg";
};

export function Hearts({ rating, size = "sm" }: Readonly<Props>) {
    if (!rating) return null;
    const iconSize = size === "lg" ? 20 : 14;
    return (
        <View style={styles.row}>
            {Array.from({ length: 5 }, (_, i) => {
                const filled = i < Math.floor(rating);
                const half = !filled && i < rating;
                let iconName: "heart" | "heart-half" | "heart-outline" =
                    "heart-outline";
                if (filled) iconName = "heart";
                else if (half) iconName = "heart-half";
                return (
                    <Ionicons
                        key={i}
                        name={iconName}
                        size={iconSize}
                        color={Colors.accentMagenta}
                    />
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", gap: Spacing.micro },
});
