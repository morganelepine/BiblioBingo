import { Bingo } from "../types";
import { isDateWithinRange } from "./date";

export function isBingoComplete(bingo: Bingo): boolean {
    return bingo.cells.filter((c) => c.completed).length === bingo.grid_size;
}

/**
 * True unless `readAt` falls outside `bingo`'s own valid_from/valid_until window
 * Jokers and not-yet-read ideas (no `readAt`) are always eligible.
 */
export function isBingoEligibleForBookDate(
    bingo: Pick<Bingo, "valid_from" | "valid_until">,
    readAt?: string,
): boolean {
    return isDateWithinRange(readAt, bingo.valid_from, bingo.valid_until);
}
