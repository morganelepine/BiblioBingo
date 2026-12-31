import { useMemo, useState } from "react";
import { seededShuffle } from "../../lib/shuffle";
import { Bingo, BingoCell, GridSize, Theme } from "../../types";

export const CUSTOM_GRID_SIZES = [
    3, 6, 9, 12, 24,
] as const satisfies readonly GridSize[];

const DEFAULT_SIZE: GridSize = 9;

function emptyCell(position: number): BingoCell {
    return {
        id: null,
        user_bingo_id: "draft",
        position,
        theme_id: "",
        completed: false,
    };
}

/** A custom grid being made, or `bingo` being edited. */
export function useGridDraft(bingo?: Bingo) {
    const [title, setTitle] = useState(bingo?.title ?? "");
    const [size, setSize] = useState<GridSize>(
        bingo?.grid_size ?? DEFAULT_SIZE,
    );
    // By position. Themes beyond the size are kept, for when it grows back.
    const [themes, setThemes] = useState<Record<number, Theme | undefined>>(
        () =>
            Object.fromEntries(
                (bingo?.cells ?? []).map((cell) => [cell.position, cell.theme]),
            ),
    );

    const cells = useMemo(
        () =>
            Array.from({ length: size }, (_, position): BingoCell => {
                const theme = themes[position];
                const saved = bingo?.cells.find((c) => c.position === position);
                return {
                    ...(saved ?? emptyCell(position)),
                    theme_id: theme?.id ?? "",
                    theme,
                };
            }),
        [bingo, size, themes],
    );

    const changedCells = useMemo(() => {
        const saved = new Map(
            bingo?.cells.map((cell) => [cell.position, cell.theme_id]),
        );
        return cells.filter(
            (cell) => cell.theme_id !== (saved.get(cell.position) ?? ""),
        );
    }, [bingo, cells]);

    function setTheme(position: number, theme: Theme) {
        setThemes((current) => {
            const next = { ...current, [position]: theme };
            // It may sit beyond the size, where the picker can't show it.
            for (const key of Object.keys(current).map(Number)) {
                if (key !== position && current[key]?.id === theme.id) {
                    next[key] = undefined;
                }
            }
            return next;
        });
    }

    function fillRandomly(catalogue: Theme[]) {
        const taken = new Set(
            Object.values(themes).map((theme) => theme?.id),
        );
        const available = seededShuffle(
            catalogue.filter((theme) => !taken.has(theme.id)),
            Math.floor(Math.random() * 2 ** 31),
        );
        const next = { ...themes };
        for (let position = 0; position < size; position++) {
            next[position] ??= available.pop();
        }
        setThemes(next);
    }

    return {
        title,
        setTitle,
        size,
        setSize,
        cells,
        changedCells,
        missing: cells.filter((cell) => !cell.theme).length,
        setTheme,
        fillRandomly,
    };
}
