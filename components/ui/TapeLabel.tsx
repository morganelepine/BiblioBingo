import { StyleSheet, View } from "react-native";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
import { Tape } from "./Tape";
import { Text } from "./Text";

type Props = {
    label: string;
    color?: string;
};

/** A block's title on a strip of tape, astride the top edge of its parent. */
export function TapeLabel({
    label,
    color = Colors.blockSalmon,
}: Readonly<Props>) {
    return (
        <View style={styles.row} pointerEvents="none">
            <View style={styles.strip}>
                <Tape color={color} stripes={10} fill />
                <Text style={styles.text}>{label}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        position: "absolute",
        top: -12,
        left: 0,
        right: 0,
        alignItems: "center",
    },
    strip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xxs,
        transform: [{ rotate: "-1.5deg" }],
    },
    text: {
        fontSize: FontSize.caption,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
});
