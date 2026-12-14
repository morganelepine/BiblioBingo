import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TrackBar } from "./TrackBar";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { plural } from "../../lib/plural";

type Props = {
    /** Announced, and shown unless `children` draws the label. */
    label: string;
    children?: ReactNode;
    count: number;
    /** The longest bar of the chart. */
    max: number;
    color: string;
    labelLines?: number;
};

/** One line of a stats bar chart: label, bar, number of books. */
export function BarRow({
    label,
    count,
    max,
    color,
    labelLines = 1,
    children,
}: Readonly<Props>) {
    return (
        <View
            style={styles.row}
            accessible
            accessibilityLabel={`${label} : ${plural(count, "livre")}`}
        >
            {children ? (
                <View style={styles.label}>{children}</View>
            ) : (
                <Text
                    style={[styles.label, styles.labelText]}
                    numberOfLines={labelLines}
                >
                    {label}
                </Text>
            )}
            <TrackBar count={count} max={max} color={color} />
            <Text style={styles.count}>{count}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs,
    },
    label: { width: 92 },
    labelText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
    },
    count: {
        width: 24,
        textAlign: "right",
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.inkSecondary,
    },
});
