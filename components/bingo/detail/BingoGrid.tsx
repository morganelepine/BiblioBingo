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
import { COVER_RATIO } from "../../books/BookPhoto";
import { BingoCell } from "./BingoCell";

// The tapes stick out of the covers: they must clear the row above.
const ROW_GAP = Spacing.md;
// Just enough for two covers leaning towards each other.
const COLUMN_GAP = Spacing.sm;
const STACKED_WIDTH = 0.45;
const LARGE_GRID = 24;

type Props = {
    bingo: Pick<Bingo, "id" | "grid_size" | "cells">;
    onCellPress?: (cell: BingoCellType) => void;
    /** Fits the rows in the height available, instead of scrolling. */
    expand?: boolean;
};

function getColumns(cellCount: number): number {
    if (cellCount === 3) return 1;
    return cellCount === 6 ? 2 : 3;
}

export function BingoGrid({
    bingo,
    onCellPress,
    expand = false,
}: Readonly<Props>) {
    const numColumns = getColumns(bingo.cells.length);
    const isAlphabet = isAlphabetGrid(bingo);
    const colors = useMemo(
        () => (isAlphabet ? letterColors(bingo.id, numColumns) : undefined),
        [isAlphabet, bingo.id, numColumns],
    );

    const rows: BingoCellType[][] = [];
    for (let i = 0; i < bingo.cells.length; i += numColumns) {
        rows.push(bingo.cells.slice(i, i + numColumns));
    }

    // Cells get a size in pixels: a cover keeps its proportions in both
    // directions, which flex alone can't do.
    const [area, setArea] = useState<{ width: number; height: number }>();

    function handleLayout(event: LayoutChangeEvent) {
        const { width, height } = event.nativeEvent.layout;
        setArea((current) =>
            // Without `expand`, the height follows from the cells themselves.
            current?.width === width && (!expand || current.height === height)
                ? current
                : { width, height },
        );
    }

    function getCellSize({ width, height }: NonNullable<typeof area>) {
        const cellWidth =
            numColumns === 1
                ? width * STACKED_WIDTH
                : (width - (numColumns - 1) * COLUMN_GAP) / numColumns;
        // The proportions of a cover, for the books read to fill their cell.
        const coverHeight = cellWidth / COVER_RATIO;
        const cellHeight = expand
            ? Math.min(
                  (height - (rows.length - 1) * ROW_GAP) / rows.length,
                  coverHeight,
              )
            : coverHeight;
        return { width: cellWidth, height: cellHeight };
    }

    const cellSize = area && getCellSize(area);

    return (
        <View style={[styles.margins, expand && styles.expand]}>
            <View
                style={[styles.grid, expand && styles.expand]}
                onLayout={handleLayout}
            >
                {cellSize &&
                    rows.map((row) => (
                        <View
                            key={row[0].position}
                            style={[
                                styles.row,
                                numColumns === 1 && styles.rowStacked,
                            ]}
                        >
                            {row.map((cell) => (
                                <BingoCell
                                    key={cell.position}
                                    cell={cell}
                                    letter={
                                        isAlphabet
                                            ? letterAt(cell.position)
                                            : undefined
                                    }
                                    example={
                                        isAlphabet
                                            ? exampleAuthorAt(cell.position)
                                            : undefined
                                    }
                                    color={colors?.[cell.position]}
                                    onPress={onCellPress}
                                    width={cellSize.width}
                                    height={cellSize.height}
                                    calm={bingo.cells.length >= LARGE_GRID}
                                />
                            ))}
                        </View>
                    ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    margins: { paddingHorizontal: Spacing.md },
    grid: { gap: ROW_GAP },
    expand: { flex: 1 },
    row: { flexDirection: "row", gap: COLUMN_GAP },
    rowStacked: { justifyContent: "center" },
});
