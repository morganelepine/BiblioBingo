import {
    StyleSheet,
    Text,
    TouchableOpacity,
    type ViewStyle,
} from "react-native";
import { Colors, FontSize, FontWeight } from "../../constants/theme";

interface Props {
    label: string;
    onPress: () => void;
    accessibilityLabel?: string;
    /** Placement only (margins, alignment). */
    style?: ViewStyle;
}

export function TextActionLink({
    label,
    onPress,
    accessibilityLabel,
    style,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={style}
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
