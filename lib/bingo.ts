import { CategoryBlock, Colors } from "../constants/theme";
import { Bingo, BingoCell, ThematicTemplate, Theme } from "../types";
import { isAlphabetGrid } from "./alphabetGrid";
import { isBingoExpired, isDateWithinRange, toLocalDateString } from "./date";

/** Identifies a cell even before it has a row (its `id` is null until then). */
export function cellKey(
    cell: Pick<BingoCell, "user_bingo_id" | "position">,
): string {
    return `${cell.user_bingo_id}:${cell.position}`;
}

export function isBingoComplete(bingo: Bingo): boolean {
    return bingo.cells.filter((c) => c.completed).length === bingo.grid_size;
}

/**
 * Whether a "late" card is of use on this grid. It can only be reopened once:
 * `extended_until` is set for good.
 */
export function isBingoReopenable(bingo: Bingo): boolean {
    return (
        bingo.kind === "thematic" &&
        !bingo.extended_until &&
        isBingoExpired(bingo.valid_until) &&
        !isBingoComplete(bingo)
    );
}

/** Closed by its owner, who can open it again. No card extends a custom grid:
 * only archiving sets `extended_until` on one. */
export function isBingoArchived(bingo: Bingo): boolean {
    return bingo.kind === "custom" && !!bingo.extended_until;
}

/** Whether a "swap" card can change a theme of this grid: the alphabet's letters
 * are fixed, and a custom grid's themes are edited for free. */
export function isSwappable(bingo: Pick<Bingo, "kind" | "grid_size">): boolean {
    return bingo.kind !== "custom" && !isAlphabetGrid(bingo);
}

const YEAR_LONG_MIN_DAYS = 180;

/** Runs over the year, like the alphabet grid, rather than for a season or an
 * event. From its dates: an admin may open or close a grid a bit off the year. */
export function isYearLongTemplate(
    template: Pick<ThematicTemplate, "valid_from" | "valid_until">,
): boolean {
    const duration =
        Date.parse(template.valid_until) - Date.parse(template.valid_from);
    return duration / 86_400_000 >= YEAR_LONG_MIN_DAYS;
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
 * First day (YYYY-MM-DD) a book can count on `bingo`: its `valid_from`, or the
 * day it was added if earlier (a grid unlocked early with an avant-première card).
 */
export function getBingoStartDate(
    bingo: Pick<Bingo, "valid_from" | "created_at">,
): string | undefined {
    if (!bingo.valid_from) return undefined;
    const addedOn = toLocalDateString(new Date(bingo.created_at));
    return new Date(
        Math.min(
            Date.parse(`${addedOn}T00:00:00Z`),
            Date.parse(`${bingo.valid_from}T00:00:00Z`),
        ),
    )
        .toISOString()
        .slice(0, 10);
}

/**
 * True unless `readAt` falls outside `bingo`'s own window
 * (from getBingoStartDate to valid_until).
 * Jokers and not-yet-read ideas (no `readAt`) are always eligible.
 */
export function isBingoEligibleForBookDate(
    bingo: Pick<Bingo, "valid_from" | "valid_until" | "created_at">,
    readAt?: string,
): boolean {
    return isDateWithinRange(
        readAt,
        getBingoStartDate(bingo),
        bingo.valid_until,
    );
}

/**
 * True when a book read on `readAt` needs a "flashback" card to go onto `bingo`:
 * a current grid whose dates don't cover it, with a free case left.
 */
export function isFlashbackTarget(
    bingo: Pick<Bingo, "valid_from" | "valid_until" | "created_at" | "cells">,
    readAt?: string,
): boolean {
    return (
        !!readAt &&
        !isBingoExpired(bingo.valid_until) &&
        !isBingoEligibleForBookDate(bingo, readAt) &&
        bingo.cells.some((cell) => !cell.completed)
    );
}

/** A cell's color in its grid, from its theme's category. */
export function getThemeColor(
    theme: Pick<Theme, "category"> | null | undefined,
): string {
    return theme?.category ? CategoryBlock[theme.category] : Colors.surfaceSoft;
}
