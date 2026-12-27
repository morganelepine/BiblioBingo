import { StyleSheet, TouchableOpacity, type ViewStyle } from "react-native";
import { Text } from "./Text";
import { Colors, FontSize, FontWeight } from "../../constants/theme";

interface Props {
    label: string;
    onPress: () => void;
    accessibilityLabel?: string;
    /** For a link that shows or hides content. */
    expanded?: boolean;
    /** Placement only (margins, alignment). */
    style?: ViewStyle;
}

export function TextActionLink({
    label,
    onPress,
    accessibilityLabel,
    expanded,
    style,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={style}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={
                expanded === undefined ? undefined : { expanded }
            }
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
