import { useMemo, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import { Spacing } from "../../../constants/theme";
import {
    exampleAuthorAt,
    isAlphabetGrid,
    letterAt,
    letterColors,
} from "../../../lib/alphabetGrid";
import { Bingo, BingoCell as BingoCellType } from "../../../types";
import { BingoCell } from "./BingoCell";

type Props = {
    bingo: Bingo;
    onCellPress?: (cell: BingoCellType) => void;
    expand?: boolean;
    showCovers?: boolean;
    accent?: string;
};

export function BingoGrid({
    bingo,
    onCellPress,
    expand = false,
    showCovers = false,
    accent,
}: Readonly<Props>) {
    const isStacked = bingo.cells.length === 3;
    let numColumns = 3;
    if (isStacked) {
        numColumns = 1;
    } else if (bingo.cells.length === 6) {
        numColumns = 2;
    }
    const shouldExpand = expand;
    const isAlphabet = isAlphabetGrid(bingo);
    const colors = useMemo(
        () => (isAlphabet ? letterColors(bingo.id, numColumns) : undefined),
        [isAlphabet, bingo.id, numColumns],
    );

    // Combining `aspectRatio` with `flex: 1` on a row's children is
    // unreliable in Yoga — cells with different content (text vs. an
    // absolutely-positioned cover image) can end up with different
    // computed widths instead of splitting the row evenly. Measuring the
    // row's actual width and deriving a fixed pixel cell size sidesteps
    // that entirely.
    const [rowWidth, setRowWidth] = useState<number | null>(null);
    const cellSize =
        !isStacked && rowWidth
            ? (rowWidth - (numColumns - 1) * Spacing.xs) / numColumns
            : undefined;

    function handleRowLayout(event: LayoutChangeEvent) {
        const width = event.nativeEvent.layout.width;
        setRowWidth((current) => (current === width ? current : width));
    }

    const rows: BingoCellType[][] = [];
    for (let i = 0; i < bingo.cells.length; i += numColumns) {
        rows.push(bingo.cells.slice(i, i + numColumns));
    }

    return (
        <View style={[styles.grid, shouldExpand && styles.gridExpand]}>
            {rows.map((row) => (
                <View
                    key={row[0].position}
                    style={[
                        styles.row,
                        shouldExpand && styles.rowExpand,
                        isStacked && styles.rowStacked,
                    ]}
                    onLayout={isStacked ? undefined : handleRowLayout}
                >
                    {row.map((cell) => (
                        <BingoCell
                            key={cell.position}
                            cell={cell}
                            letter={
                                isAlphabet ? letterAt(cell.position) : undefined
                            }
                            example={
                                isAlphabet
                                    ? exampleAuthorAt(cell.position)
                                    : undefined
                            }
                            color={colors?.[cell.position]}
                            onPress={onCellPress}
                            shouldExpand={shouldExpand}
                            square={isStacked}
                            size={cellSize}
                            showCover={showCovers}
                            accent={accent}
                        />
                    ))}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    grid: {
        gap: Spacing.xs,
        paddingHorizontal: Spacing.sm,
    },
    gridExpand: {
        flex: 1,
    },
    row: {
        flexDirection: "row",
        gap: Spacing.xs,
    },
    rowExpand: {
        flex: 1,
    },
    rowStacked: {
        justifyContent: "center",
    },
});
