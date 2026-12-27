import { StyleSheet, View, type ViewStyle } from "react-native";

type Props = {
    color: string;
    /** More of them for a longer strip. */
    stripes?: number;
    /** Placement only: the parent says where it is stuck. */
    style?: ViewStyle;
};

/** A strip of washi tape, purely decorative. */
export function Tape({ color, stripes = 4, style }: Readonly<Props>) {
    return (
        <View
            style={[styles.tape, { backgroundColor: color }, style]}
            pointerEvents="none"
        >
            {Array.from({ length: stripes }, (_, i) => (
                <View key={i} style={styles.stripe} />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    tape: {
        position: "absolute",
        width: 58,
        height: 18,
        flexDirection: "row",
        justifyContent: "space-evenly",
        opacity: 0.9,
    },
    stripe: { width: 6, backgroundColor: "rgba(255, 255, 255, 0.3)" },
});
