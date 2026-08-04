import { Bingo } from "../types";

export function isBingoComplete(bingo: Bingo): boolean {
    return bingo.cells.filter((c) => c.completed).length === bingo.grid_size;
}
