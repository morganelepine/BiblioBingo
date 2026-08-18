import { StyleSheet, View } from "react-native";
import { BorderRadius, Colors } from "../../constants/theme";

type Props = {
    count: number;
    max: number;
    color: string;
};

export function TrackBar({ count, max, color }: Readonly<Props>) {
    return (
        <View style={styles.track}>
            <View
                style={[
                    styles.fill,
                    {
                        width: `${(count / max) * 100}%`,
                        backgroundColor: color,
                    },
                ]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    track: {
        flex: 1,
        height: 14,
        borderRadius: BorderRadius.pill,
        backgroundColor: Colors.hairlineSoft,
        overflow: "hidden",
    },
    fill: {
        height: "100%",
        borderRadius: BorderRadius.pill,
    },
});
