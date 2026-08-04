import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { Colors, FontSize, FontWeight } from "../../../constants/theme";

interface Props {
    label: string;
    onPress: () => void;
    accessibilityLabel?: string;
}

export function TextActionLink({
    label,
    onPress,
    accessibilityLabel,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
        >
            <Text style={styles.link}>{label}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    link: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.medium,
        color: Colors.inkSecondary,
        textDecorationLine: "underline",
    },
});
