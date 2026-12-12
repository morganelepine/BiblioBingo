import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Spacing } from "../../../constants/theme";
import { StatTile } from "../../ui/StatTile";

export type ReadingTile = { label: string; value: string; color: string };

type Props = {
    /** Stacked on the left. */
    tiles: ReadingTile[];
    /** On the right, as tall as the stack. */
    side?: ReadingTile;
    onPress?: () => void;
    pressLabel?: string;
};

export function ReadingCard({
    tiles,
    side,
    onPress,
    pressLabel,
}: Readonly<Props>) {
    const row = (
        <View style={styles.row}>
            <View style={styles.stack}>
                {tiles.map((tile) => (
                    <StatTile key={tile.label} {...tile} detail />
                ))}
            </View>
            {side ? <StatTile {...side} detail /> : null}
        </View>
    );
    if (!onPress) return row;
    return (
        <TouchableOpacity
            onPress={onPress}
            accessibilityRole="link"
            accessibilityLabel={pressLabel}
        >
            {row}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", gap: Spacing.xs },
    stack: { flex: 1, gap: Spacing.xs },
});
