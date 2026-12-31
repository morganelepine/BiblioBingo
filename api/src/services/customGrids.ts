import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";
import { isExpired, startOfTodayUtc } from "./bingos.js";
import { lockProfile } from "./locks.js";
import { ALPHABET_GRID_SIZE } from "./templates.js";

// Grids users make for themselves: a private "custom" template,
// used by its creator's grid only and deleted with it.

export const CUSTOM_GRID_SIZES = [3, 6, 9, 12, 24] as const;
export const MAX_ONGOING_CUSTOM_GRIDS = 5;

// The alphabet grid's letters only make sense on that grid.
const PICKABLE_THEMES = {
    template_cells: {
        none: { template: { grid_size: ALPHABET_GRID_SIZE } },
    },
} satisfies Prisma.ThemeWhereInput;

// Without the recommended book: revealing it costs a "reco" card.
export function listPickableThemes(db: Db) {
    return db.theme.findMany({
        where: PICKABLE_THEMES,
        orderBy: [{ category: "asc" }, { label: "asc" }],
        select: { id: true, label: true, category: true },
    });
}

async function assertPickable(
    tx: Prisma.TransactionClient,
    themeIds: string[],
) {
    const found = await tx.theme.count({
        where: { ...PICKABLE_THEMES, id: { in: themeIds } },
    });
    if (found !== themeIds.length) throw new HttpError(404, "Theme not found");
}

// Neither finished nor expired: those no longer count towards the limit.
async function countOngoing(tx: Prisma.TransactionClient, userId: string) {
    const grids = await tx.userBingo.findMany({
        where: {
            user_id: userId,
            is_archived: false,
            template: { kind: "custom" },
        },
        select: {
            grid_size: true,
            extended_until: true,
            template: { select: { valid_until: true } },
            _count: { select: { cells: { where: { completed: true } } } },
        },
    });
    return grids.filter(
        (grid) => !isExpired(grid) && grid._count.cells < grid.grid_size,
    ).length;
}

// One theme per cell, in order: their number is the grid's size.
// Starts today, so that older books still need a "flashback" card.
// Grants no card, unlike thematic grids: users could make grids just for them.
export function createCustomBingo(
    db: Db,
    userId: string,
    grid: { title: string; theme_ids: string[]; valid_until: Date | null },
) {
    const today = startOfTodayUtc();
    if (grid.valid_until && grid.valid_until < today) {
        throw new HttpError(400, "valid_until is in the past");
    }
    return db.$transaction(async (tx) => {
        await lockProfile(tx, userId);
        if ((await countOngoing(tx, userId)) >= MAX_ONGOING_CUSTOM_GRIDS) {
            throw new HttpError(409, "Too many ongoing custom grids");
        }
        await assertPickable(tx, grid.theme_ids);

        const shared = {
            title: grid.title,
            grid_size: grid.theme_ids.length,
        };
        const template = await tx.bingoTemplate.create({
            data: {
                ...shared,
                kind: "custom",
                valid_from: today,
                valid_until: grid.valid_until,
                created_by: userId,
            },
            select: { id: true },
        });
        await tx.bingoTemplateCell.createMany({
            data: grid.theme_ids.map((theme_id, position) => ({
                template_id: template.id,
                theme_id,
                position,
            })),
        });
        return tx.userBingo.create({
            data: { ...shared, user_id: userId, template_id: template.id },
            select: { id: true },
        });
    });
}

// Renames the grid, and changes the themes of cells not completed yet.
// Ideas pinned to those cells matched the old themes: they are unpinned, and stay in the library.
export function updateCustomBingo(
    db: Db,
    userId: string,
    bingoId: string,
    changes: {
        title?: string;
        themes?: { position: number; theme_id: string }[];
    },
) {
    return db.$transaction(async (tx) => {
        await lockProfile(tx, userId);
        const bingo = await tx.userBingo.findFirst({
            where: { id: bingoId, user_id: userId },
            select: {
                extended_until: true,
                template: {
                    select: {
                        id: true,
                        kind: true,
                        valid_until: true,
                        cells: { select: { position: true, theme_id: true } },
                    },
                },
                cells: {
                    where: { completed: true },
                    select: { position: true },
                },
            },
        });
        if (!bingo) throw new HttpError(404, "Not found");
        const { template } = bingo;
        if (template.kind !== "custom") {
            throw new HttpError(409, "Only custom grids can be edited");
        }

        if (changes.title !== undefined) {
            const data = { title: changes.title };
            await tx.bingoTemplate.update({ where: { id: template.id }, data });
            await tx.userBingo.update({ where: { id: bingoId }, data });
        }

        if (!changes.themes?.length) return;
        if (isExpired(bingo)) throw new HttpError(409, "Grid expired");
        const themes = new Map(
            template.cells.map((cell) => [cell.position, cell.theme_id]),
        );
        const completed = new Set(bingo.cells.map((cell) => cell.position));
        for (const { position, theme_id } of changes.themes) {
            if (!themes.has(position)) throw new HttpError(404, "Not found");
            if (completed.has(position)) {
                throw new HttpError(409, "Cell already completed");
            }
            themes.set(position, theme_id);
        }
        if (new Set(themes.values()).size !== themes.size) {
            throw new HttpError(409, "Theme already on the grid");
        }
        await assertPickable(
            tx,
            changes.themes.map((change) => change.theme_id),
        );

        const positions = {
            in: changes.themes.map((change) => change.position),
        };
        await tx.userBingoCell.deleteMany({
            where: {
                user_bingo_id: bingoId,
                position: positions,
                completed: false,
            },
        });
        await tx.bingoTemplateCell.deleteMany({
            where: { template_id: template.id, position: positions },
        });
        await tx.bingoTemplateCell.createMany({
            data: changes.themes.map((change) => ({
                template_id: template.id,
                ...change,
            })),
        });
    });
}

// Closes an ongoing grid, or opens it again until its own end date, if any
// (410 once that one has passed).
// Archived, it ended yesterday: every rule about expired grids then applies to it.
// On the grid and not its template, whose end can't precede its start (a grid made today).
export function setCustomBingoArchived(
    db: Db,
    userId: string,
    bingoId: string,
    archived: boolean,
) {
    return db.$transaction(async (tx) => {
        await lockProfile(tx, userId);
        const bingo = await tx.userBingo.findFirst({
            where: { id: bingoId, user_id: userId },
            select: {
                extended_until: true,
                template: { select: { kind: true, valid_until: true } },
            },
        });
        if (!bingo) throw new HttpError(404, "Not found");
        if (bingo.template.kind !== "custom") {
            throw new HttpError(409, "Only custom grids can be archived");
        }
        if (archived === (bingo.extended_until !== null)) return;
        if (isExpired({ ...bingo, extended_until: null })) {
            throw new HttpError(archived ? 409 : 410, "Grid expired");
        }

        const yesterday = startOfTodayUtc();
        yesterday.setUTCDate(yesterday.getUTCDate() - 1);
        await tx.userBingo.update({
            where: { id: bingoId },
            data: { extended_until: archived ? yesterday : null },
        });
        if (
            !archived &&
            (await countOngoing(tx, userId)) > MAX_ONGOING_CUSTOM_GRIDS
        ) {
            throw new HttpError(409, "Too many ongoing custom grids");
        }
    });
}
