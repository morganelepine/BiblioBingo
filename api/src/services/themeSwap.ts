import type { Db } from "../db/prisma.js";
import type { Prisma, ThemePeriod } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";
import { startOfTodayUtc } from "./bingos.js";
import { spendCard } from "./cardInventory.js";
import { openPosition, removeSuggestion } from "./cells.js";
import { lockProfile } from "./locks.js";
import { ALPHABET_GRID_SIZE } from "./templates.js";

type Tx = Prisma.TransactionClient;
type Target = { bingoId: string; position: number };

// The season shared by more than half of a grid's themes, if any.
function seasonOf(
    themes: { periods: ThemePeriod[] }[],
): ThemePeriod | undefined {
    const counts = new Map<ThemePeriod, number>();
    for (const period of themes.flatMap((theme) => theme.periods)) {
        counts.set(period, (counts.get(period) ?? 0) + 1);
    }
    const [top] = [...counts].sort((a, b) => b[1] - a[1]);
    return top && top[1] > themes.length / 2 ? top[0] : undefined;
}

// The themes an empty cell can be swapped to. A seasonal thematic grid stays in its season,
// any other grid keeps the cell's category. Never a theme already on the grid
// or completed on another current one, nor a letter of the alphabet grid.
async function swapOptions(tx: Tx, userId: string, target: Target) {
    const { themeId, existingId } = await openPosition(
        tx,
        userId,
        target.bingoId,
        target.position,
    );
    const { template, theme_swaps } = await tx.userBingo.findUniqueOrThrow({
        where: { id: target.bingoId },
        select: {
            template: {
                select: {
                    id: true,
                    kind: true,
                    grid_size: true,
                    valid_from: true,
                    cells: { select: { theme: { select: { periods: true } } } },
                },
            },
            theme_swaps: { select: { theme_id: true } },
        },
    });
    if (template.kind === "custom") {
        throw new HttpError(409, "A custom grid's themes are edited, not swapped");
    }
    if (template.grid_size === ALPHABET_GRID_SIZE) {
        throw new HttpError(409, "The alphabet grid's themes can't be swapped");
    }

    const thematic = template.kind === "thematic";
    const season = thematic
        ? seasonOf(template.cells.map((cell) => cell.theme))
        : undefined;
    const { category } = await tx.theme.findUniqueOrThrow({
        where: { id: themeId },
        select: { category: true },
    });
    // Every size of the yearly edition: the main grid may grow later, and
    // would then bring a second copy of the swapped-in theme.
    const ownTemplates: Prisma.BingoTemplateWhereInput = thematic
        ? { id: template.id }
        : { kind: "constant", valid_from: template.valid_from };

    // The opposite of isExpired, as a filter.
    const today = startOfTodayUtc();
    const currentGrids: Prisma.UserBingoWhereInput = {
        user_id: userId,
        is_archived: false,
        OR: [
            { extended_until: { gte: today } },
            {
                extended_until: null,
                template: {
                    OR: [{ valid_until: null }, { valid_until: { gte: today } }],
                },
            },
        ],
    };

    const themes = await tx.theme.findMany({
        where: {
            ...(season ? { periods: { has: season } } : { category }),
            id: { notIn: theme_swaps.map((swap) => swap.theme_id) },
            user_bingo_cells: {
                none: { completed: true, user_bingo: currentGrids },
            },
            template_cells: {
                none: {
                    template: {
                        OR: [ownTemplates, { grid_size: ALPHABET_GRID_SIZE }],
                    },
                },
            },
        },
        select: { id: true, label: true, category: true },
    });
    return { themes, existingId, templateId: template.id };
}

export function listSwapThemes(db: Db, userId: string, target: Target) {
    return db.$transaction(
        async (tx) => (await swapOptions(tx, userId, target)).themes,
    );
}

// Gives an empty cell the theme the user kept, spending a swap card.
// An idea pinned to the cell matched the old theme: it is unpinned, and stays in the library.
export function playSwapCard(
    db: Db,
    userId: string,
    target: Target,
    themeId: string,
) {
    return db.$transaction(async (tx) => {
        // Two swaps at once could otherwise bring the same theme twice.
        await lockProfile(tx, userId);
        const { themes, existingId, templateId } = await swapOptions(
            tx,
            userId,
            target,
        );
        if (!themes.some((theme) => theme.id === themeId)) {
            throw new HttpError(409, "This theme can't be used on this cell");
        }

        await spendCard(tx, userId, "swap", {
            used_on_theme_id: themeId,
            used_on_grid_id: templateId,
        });
        if (existingId) await removeSuggestion(tx, userId, existingId);
        const { theme } = await tx.userBingoThemeSwap.upsert({
            where: {
                user_bingo_id_position: {
                    user_bingo_id: target.bingoId,
                    position: target.position,
                },
            },
            create: {
                user_bingo_id: target.bingoId,
                position: target.position,
                theme_id: themeId,
            },
            update: { theme_id: themeId },
            select: { theme: true },
        });
        return theme;
    });
}
