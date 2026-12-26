import type { ReactNode } from "react";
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
    /** Label above a small value, for text details rather than figures. */
    detail?: boolean;
};

export function StatTile({
    value,
    label,
    color,
    detail = false,
}: Readonly<Props>) {
    const labelText = <Text style={styles.label}>{label}</Text>;
    return (
        <View
            style={[
                styles.stat,
                detail && styles.detail,
                { backgroundColor: color },
            ]}
        >
            {detail ? labelText : null}
            <Text style={[styles.number, detail && styles.detailValue]}>
                {value}
            </Text>
            {detail ? null : labelText}
        </View>
    );
}

/** Tiles side by side, sharing the width. */
export function StatTileRow({ children }: Readonly<{ children: ReactNode }>) {
    return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        gap: Spacing.xs,
        marginBottom: Spacing.xs,
    },
    stat: {
        flex: 1,
        borderRadius: BorderRadius.md,
        padding: Spacing.sm,
        alignItems: "center",
    },
    detail: { gap: Spacing.xxs, justifyContent: "center" },
    detailValue: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.medium,
        textAlign: "center",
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
