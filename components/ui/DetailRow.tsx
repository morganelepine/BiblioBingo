import { StyleSheet, View } from "react-native";
import { TapeLabel } from "./TapeLabel";
import { Text } from "./Text";
import { BorderRadius, Colors, FontSize, Spacing } from "../../constants/theme";

type Props = {
    label: string;
    value: string;
    quote?: boolean;
};

export function DetailRow({ label, value, quote = false }: Readonly<Props>) {
    if (quote) {
        return (
            <View style={styles.quoteWrapper}>
                <View style={styles.quoteBox}>
                    <Text style={styles.quoteValue}>{value}</Text>
                </View>
                <TapeLabel label={label} />
            </View>
        );
    }

    return (
        <View style={styles.row}>
            <Text style={styles.rowLabel}>{label}</Text>
            <Text style={styles.rowValue}>{value}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { gap: 2 },
    rowLabel: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textTransform: "uppercase",
        letterSpacing: 0.6,
    },
    rowValue: {
        fontSize: FontSize.body,
        color: Colors.ink,
    },

    quoteWrapper: {
        marginTop: Spacing.md,
    },
    quoteBox: {
        backgroundColor: `${Colors.blockSalmon}33`,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.sm,
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.sm,
    },
    quoteValue: {
        marginTop: Spacing.xs,
        fontSize: FontSize.bodyXs,
        color: Colors.ink,
        fontStyle: "italic",
        letterSpacing: 0.15,
    },
});
