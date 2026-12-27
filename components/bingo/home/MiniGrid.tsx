import { memo } from "react";
import { StyleSheet, View } from "react-native";
import {
    BorderRadius,
    CategoryBlock,
    Colors,
    Spacing,
} from "../../../constants/theme";
import type { BingoCell } from "../../../types";

const COLUMNS = 12;
// A dozen squares on one line would look lost: two lines of larger ones.
const SMALL_GRID_COLUMNS = 6;
const GAP = 6;

type Props = { cells: BingoCell[] };

/**
 * A grid at a glance on a dark block, from 12 to 60 squares: the books read
 * come first, in their theme's color. Decorative: the card tells the count.
 */
export const MiniGrid = memo(function MiniGrid({ cells }: Readonly<Props>) {
    const isSmall = cells.length <= COLUMNS;
    const columns = isSmall ? SMALL_GRID_COLUMNS : COLUMNS;
    const sorted = [
        ...cells.filter((cell) => cell.completed),
        ...cells.filter((cell) => !cell.completed),
    ];
    const rows: BingoCell[][] = [];
    for (let i = 0; i < sorted.length; i += columns) {
        rows.push(sorted.slice(i, i + columns));
    }

    return (
        <View style={styles.grid}>
            {rows.map((row) => (
                <View key={row[0].position} style={styles.row}>
                    {row.map((cell) => (
                        <View
                            key={cell.position}
                            style={[
                                styles.square,
                                isSmall && styles.large,
                                cell.completed
                                    ? { backgroundColor: squareColor(cell) }
                                    : styles.empty,
                            ]}
                        />
                    ))}
                </View>
            ))}
        </View>
    );
});

function squareColor(cell: BingoCell): string {
    const category = cell.theme?.category;
    return (category && CategoryBlock[category]) ?? Colors.blockLavender;
}

const styles = StyleSheet.create({
    grid: { gap: GAP, paddingBottom: Spacing.xxs },
    row: { flexDirection: "row", gap: GAP },
    square: { flex: 1, height: 20, borderRadius: BorderRadius.xs + 2 },
    large: { height: 26 },
    empty: {
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: Colors.outlineOnDark,
    },
});
