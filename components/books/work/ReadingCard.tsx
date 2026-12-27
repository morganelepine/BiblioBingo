import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../ui/Text";
import { Colors, Spacing } from "../../../constants/theme";
import { StatTile } from "../../ui/StatTile";
import { workTextStyles } from "./workTextStyles";

type ReadingTile = { label: string; value: string; color: string };

type Props = {
    /** Stacked on the left. */
    tiles?: ReadingTile[];
    /** A single line in place of the tiles. */
    text?: string;
    /** Free content in place of the tiles. */
    children?: ReactNode;
    /** On the right, as tall as the stack. */
    side?: ReadingTile;
    onPress?: () => void;
    pressLabel?: string;
    /** Without it, the actions are offered elsewhere (the section's corner). */
    onActions?: () => void;
};

// Four tiles read better two by two than as a tall stack beside one.
function tileRows(tiles: ReadingTile[], side?: ReadingTile) {
    if (!side || tiles.length !== 3) return null;
    const [first, ...rest] = tiles;
    return [[first, side], rest];
}

export function ReadingCard({
    tiles = [],
    text,
    children,
    side,
    onPress,
    pressLabel,
    onActions,
}: Readonly<Props>) {
    const rows = tileRows(tiles, side);
    const content =
        children ??
        (text ? (
            <Text style={workTextStyles.body}>{text}</Text>
        ) : rows ? (
            <View style={styles.stack}>
                {rows.map((row) => (
                    <View key={row[0].label} style={styles.tiles}>
                        {row.map((tile) => (
                            <StatTile key={tile.label} {...tile} detail />
                        ))}
                    </View>
                ))}
            </View>
        ) : (
            <View style={styles.tiles}>
                <View style={styles.stack}>
                    {tiles.map((tile) => (
                        <StatTile key={tile.label} {...tile} detail />
                    ))}
                </View>
                {side ? <StatTile {...side} detail /> : null}
            </View>
        ));

    return (
        // Beside free content, the actions sit in the top corner.
        <View style={[styles.row, children ? styles.rowTop : null]}>
            {onPress ? (
                <TouchableOpacity
                    style={styles.press}
                    onPress={onPress}
                    accessibilityRole="link"
                    accessibilityLabel={pressLabel}
                >
                    {content}
                </TouchableOpacity>
            ) : (
                <View style={styles.press}>{content}</View>
            )}
            {onActions ? <ReadingActionsButton onPress={onActions} /> : null}
        </View>
    );
}

export function ReadingActionsButton({
    onPress,
}: Readonly<{ onPress: () => void }>) {
    return (
        <TouchableOpacity
            onPress={onPress}
            hitSlop={Spacing.sm}
            accessibilityRole="button"
            accessibilityLabel="Actions pour cette lecture"
        >
            <Ionicons
                name="ellipsis-vertical"
                size={20}
                color={Colors.inkSecondary}
                accessible={false}
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: Spacing.xs },
    rowTop: { alignItems: "flex-start" },
    press: { flex: 1 },
    tiles: { flexDirection: "row", gap: Spacing.xs },
    stack: { flex: 1, gap: Spacing.xs },
});
