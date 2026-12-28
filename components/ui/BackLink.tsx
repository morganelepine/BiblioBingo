import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity } from "react-native";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { Text } from "./Text";

type Props = {
    label: string;
    accessibilityLabel: string;
    onPress: () => void;
};

/** Goes back one step inside a sheet. */
export function BackLink({
    label,
    accessibilityLabel,
    onPress,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={styles.link}
            onPress={onPress}
            hitSlop={Spacing.sm}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
        >
            <Ionicons name="chevron-back" size={14} color={Colors.inkMuted} />
            <Text style={styles.label}>{label}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    link: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        marginLeft: Spacing.lg,
        marginBottom: Spacing.xs,
        gap: Spacing.xxs,
    },
    label: { fontSize: FontSize.bodyXs, color: Colors.inkMuted },
});
