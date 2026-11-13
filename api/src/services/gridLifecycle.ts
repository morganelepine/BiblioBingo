import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";
import { startOfTodayUtc } from "./bingos.js";
import { grantCardsOnce, spendCard } from "./cardInventory.js";
import { returnBooksToLibrary } from "./cells.js";
import { currentConstantEdition } from "./templates.js";

type Tx = Prisma.TransactionClient;

// Serialises one user's grid changes: the profile row lock makes a concurrent
// second request wait, then see the first one's result (e.g. "already added").
async function lockUser(tx: Tx, userId: string): Promise<void> {
    await tx.$queryRaw`SELECT id FROM profiles WHERE id = ${userId}::uuid FOR UPDATE`;
}

// Removes a thematic grid; its books go back to the library.
// The main grid is constant and can't be removed, only resized.
export function removeBingo(db: Db, userId: string, bingoId: string) {
    return db.$transaction(async (tx) => {
        const bingo = await tx.userBingo.findFirst({
            where: { id: bingoId, user_id: userId },
            select: { template: { select: { kind: true } } },
        });
        if (!bingo) throw new HttpError(404, "Not found");
        if (bingo.template.kind !== "thematic") {
            throw new HttpError(409, "Only thematic grids can be removed");
        }

        const userBooks = await returnBooksToLibrary(tx, userId, {
            user_bingo_id: bingoId,
        });
        await tx.userBingo.delete({ where: { id: bingoId } });
        return { user_books: userBooks };
    });
}

// One Joker at 24 cells and up, plus one Flashback at 48 and up;
// kept after a later downgrade, never granted twice.
const MAIN_GRID_TIERS = [
    { minSize: 24, code: "joker" },
    { minSize: 48, code: "flashback" },
] as const;

// Moves the main grid to the current constant edition of another size.
// Shrinking drops the cells beyond the new size; their books go back to the library.
export function resizeMainBingo(db: Db, userId: string, gridSize: number) {
    return db.$transaction(async (tx) => {
        await lockUser(tx, userId);
        const profile = await tx.profile.findUniqueOrThrow({
            where: { id: userId },
            select: {
                main_user_bingo: { select: { id: true, grid_size: true } },
            },
        });
        const bingo = profile.main_user_bingo;
        if (!bingo) throw new HttpError(404, "Not found");

        const template = await tx.bingoTemplate.findFirst({
            ...currentConstantEdition(gridSize),
            select: { id: true, title: true },
        });
        if (!template) throw new HttpError(409, "No edition of this size");

        if (gridSize < bingo.grid_size) {
            const dropped = {
                user_bingo_id: bingo.id,
                position: { gte: gridSize },
            };
            await returnBooksToLibrary(tx, userId, dropped);
            await tx.userBingoCell.deleteMany({ where: dropped });
        }
        await tx.userBingo.update({
            where: { id: bingo.id },
            data: {
                template_id: template.id,
                title: template.title,
                grid_size: gridSize,
            },
        });
        await tx.profile.update({
            where: { id: userId },
            data: { main_grid_size: gridSize },
        });

        const tierCards = MAIN_GRID_TIERS.filter(
            (tier) => gridSize >= tier.minSize,
        );
        await grantCardsOnce(
            tx,
            userId,
            tierCards.map((tier) => tier.code),
            "main_grid_tier",
        );
    });
}

// Adds a thematic grid: a current one for free, an upcoming one by spending
// a "grid" (avant-première) card. Every grid of 6 cells or more comes with a
// Joker, once per template (removing and re-adding it grants nothing more).
export function addThematicBingo(
    db: Db,
    userId: string,
    templateId: string,
    useGridCard: boolean,
) {
    return db.$transaction(async (tx) => {
        await lockUser(tx, userId);
        const template = await tx.bingoTemplate.findFirst({
            where: { id: templateId, kind: "thematic", archived_at: null },
            select: {
                id: true,
                title: true,
                grid_size: true,
                valid_from: true,
                valid_until: true,
            },
        });
        if (!template) throw new HttpError(404, "Not found");

        const today = startOfTodayUtc();
        if (template.valid_until < today)
            throw new HttpError(409, "This template has expired");
        const upcoming = template.valid_from > today;
        if (upcoming && !useGridCard)
            throw new HttpError(409, "This template is not available yet");
        if (!upcoming && useGridCard) {
            throw new HttpError(
                409,
                "This template is already available, no need to spend a card",
            );
        }

        const existing = await tx.userBingo.count({
            where: { user_id: userId, template_id: templateId },
        });
        if (existing) throw new HttpError(409, "This grid was already added");

        if (useGridCard)
            await spendCard(tx, userId, "grid", {
                used_on_grid_id: templateId,
            });
        const bingo = await tx.userBingo.create({
            data: {
                user_id: userId,
                template_id: templateId,
                title: template.title,
                grid_size: template.grid_size,
            },
            select: { id: true },
        });
        if (template.grid_size > 3) {
            await grantCardsOnce(
                tx,
                userId,
                ["joker"],
                `thematic_bingo:${templateId}`,
            );
        }
        return bingo;
    });
}

// Same day next month, clamped to that month's last day (Jan 31 → Feb 28),
// like Postgres' `+ interval '1 month'`.
export function addOneMonth(date: Date): Date {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const lastDayOfNextMonth = new Date(
        Date.UTC(year, month + 2, 0),
    ).getUTCDate();
    return new Date(
        Date.UTC(
            year,
            month + 1,
            Math.min(date.getUTCDate(), lastDayOfNextMonth),
        ),
    );
}

// Reopens an expired thematic grid for one month by spending a "late" card. Once per grid.
export function extendExpiredBingo(db: Db, userId: string, bingoId: string) {
    return db.$transaction(async (tx) => {
        await lockUser(tx, userId);
        const bingo = await tx.userBingo.findFirst({
            where: { id: bingoId, user_id: userId },
            select: {
                extended_until: true,
                template: {
                    select: { id: true, kind: true, valid_until: true },
                },
            },
        });
        if (!bingo) throw new HttpError(404, "Not found");
        if (bingo.template.kind !== "thematic") {
            throw new HttpError(409, "Only thematic grids can be reopened");
        }
        const today = startOfTodayUtc();
        if (bingo.template.valid_until >= today)
            throw new HttpError(409, "This grid has not expired");
        if (bingo.extended_until)
            throw new HttpError(409, "This grid was already reopened");

        await spendCard(tx, userId, "late", {
            used_on_grid_id: bingo.template.id,
        });
        return tx.userBingo.update({
            where: { id: bingoId },
            data: { extended_until: addOneMonth(today) },
            select: { extended_until: true },
        });
    });
}
