import { Bingo, BingoCell, ThematicTemplate } from "../types";
import { isBingoExpired, isDateWithinRange } from "./date";

/** Identifies a cell even before it has a row (its `id` is null until then). */
export function cellKey(
    cell: Pick<BingoCell, "user_bingo_id" | "position">,
): string {
    return `${cell.user_bingo_id}:${cell.position}`;
}

export function isBingoComplete(bingo: Bingo): boolean {
    return bingo.cells.filter((c) => c.completed).length === bingo.grid_size;
}

export type ThematicTemplateStatus = "valid" | "coming_soon" | "expired";

export function getThematicTemplateStatus(
    template: Pick<ThematicTemplate, "valid_from" | "valid_until">,
    today: string,
): ThematicTemplateStatus {
    if (template.valid_until < today) return "expired";
    if (template.valid_from > today) return "coming_soon";
    return "valid";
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

/**
 * True when a book read on `readAt` needs a "flashback" card to go onto `bingo`:
 * a current grid whose dates don't cover it, with a free case left.
 */
export function isFlashbackTarget(
    bingo: Pick<Bingo, "valid_from" | "valid_until" | "cells">,
    readAt?: string,
): boolean {
    return (
        !!readAt &&
        !isBingoExpired(bingo.valid_until) &&
        !isBingoEligibleForBookDate(bingo, readAt) &&
        bingo.cells.some((cell) => !cell.completed)
    );
}
