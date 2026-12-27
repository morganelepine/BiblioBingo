import { StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import { Colors, FontSize, Spacing } from "../../../constants/theme";
import { workTextStyles } from "./workTextStyles";

export type InfoRow = [label: string, value: string | number | null | undefined];

/** Label on the left, value on the right, rows without a value left out. */
export function InfoRows({ rows: allRows }: Readonly<{ rows: InfoRow[] }>) {
    const rows = allRows.filter(([, value]) => value);
    return (
        <View>
            {rows.map(([label, value], index) => (
                <View
                    key={label}
                    style={[
                        styles.row,
                        index < rows.length - 1 && styles.separated,
                    ]}
                >
                    <Text style={workTextStyles.caption}>{label}</Text>
                    <Text style={styles.value}>{value}</Text>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: Spacing.md,
        paddingVertical: Spacing.xs,
    },
    separated: {
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairlineSoft,
    },
    value: {
        flexShrink: 1,
        textAlign: "right",
        fontSize: FontSize.bodySm,
        color: Colors.ink,
    },
});
