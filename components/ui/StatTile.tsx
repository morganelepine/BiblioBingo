import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

type Props = {
    value: number | string;
    label: string;
    color: string;
};

export function StatTile({ value, label, color }: Readonly<Props>) {
    return (
        <View style={[styles.stat, { backgroundColor: color }]}>
            <Text style={styles.number}>{value}</Text>
            <Text style={styles.label}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    stat: {
        flex: 1,
        borderRadius: BorderRadius.md,
        padding: Spacing.sm,
        alignItems: "center",
    },
    number: {
        fontSize: FontSize.bodyLg,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    label: {
        fontFamily: FontFamily.mono,
        fontSize: 11,
        color: Colors.inkSecondary,
        marginTop: 2,
        textTransform: "uppercase",
        textAlign: "center",
        letterSpacing: 0.4,
    },
});
