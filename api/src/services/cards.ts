import type { Db } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { spendCard } from "./cardInventory.js";
import { bookOf, completeCell } from "./cells.js";

type Target = { bingoId: string; position: number };

// The caller's cards, available and used, oldest first, shaped as the cards
// screen shows them: card type, and what each used card was spent on.
export async function listOwnCards(db: Db, userId: string) {
    const cards = await db.userCard.findMany({
        where: { user_id: userId },
        orderBy: { created_at: "asc" },
        select: {
            id: true,
            status: true,
            used_at: true,
            used_on_user_bingo_cell_id: true,
            used_on_theme_id: true,
            used_on_grid_id: true,
            granted_reason: true,
            card: {
                select: {
                    id: true,
                    code: true,
                    label: true,
                    description: true,
                    icon: true,
                    coming_soon: true,
                },
            },
            used_on_theme: {
                select: {
                    label: true,
                    recommended_book_title: true,
                    recommended_book_author: true,
                },
            },
            used_on_user_bingo_cell: {
                select: {
                    position: true,
                    theme: { select: { label: true } },
                    user_bingo: { select: { title: true } },
                },
            },
            used_on_grid: { select: { title: true } },
        },
    });
    return cards.map(
        ({ card, used_on_user_bingo_cell: cell, ...userCard }) => ({
            ...userCard,
            card_type: card,
            used_on_cell: cell && {
                position: cell.position,
                theme_label: cell.theme.label,
                bingo_title: cell.user_bingo.title,
            },
        }),
    );
}

// Completes an empty cell with a joker, spending one.
export function playJokerCard(db: Db, userId: string, target: Target) {
    return db.$transaction(async (tx) => {
        const cell = await completeCell(
            tx,
            userId,
            target.bingoId,
            target.position,
            "joker",
        );
        await spendCard(tx, userId, "joker", {
            used_on_user_bingo_cell_id: cell.id,
        });
        return cell;
    });
}

// Moves a joker completion to another empty cell. No card is spent: the one
// already used follows the cell, so its history still points at a real cell.
export function moveJokerCard(
    db: Db,
    userId: string,
    sourceCellId: string,
    target: Target,
) {
    return db.$transaction(async (tx) => {
        const source = await tx.userBingoCell.findFirst({
            where: { id: sourceCellId, user_bingo: { user_id: userId } },
            select: { id: true, completion_source: true },
        });
        if (!source) throw new HttpError(404, "Not found");
        if (source.completion_source !== "joker") {
            throw new HttpError(
                409,
                "Source cell was not completed with a joker",
            );
        }

        const cell = await completeCell(
            tx,
            userId,
            target.bingoId,
            target.position,
            "joker",
        );
        await tx.userCard.updateMany({
            where: { user_id: userId, used_on_user_bingo_cell_id: source.id },
            data: { used_on_user_bingo_cell_id: cell.id },
        });
        await tx.userBingoCell.delete({ where: { id: source.id } });
        return cell;
    });
}

// Reveals a theme's recommended book, spending a reco card.
export function playRecoCard(db: Db, userId: string, themeId: string) {
    return db.$transaction(async (tx) => {
        const theme = await tx.theme.findUnique({
            where: { id: themeId },
            select: {
                label: true,
                recommended_book_title: true,
                recommended_book_author: true,
            },
        });
        if (!theme) throw new HttpError(404, "Not found");
        if (!theme.recommended_book_title) {
            throw new HttpError(
                409,
                "No recommendation available for this theme",
            );
        }
        await spendCard(tx, userId, "reco", { used_on_theme_id: themeId });
        return {
            theme_label: theme.label,
            recommended_book_title: theme.recommended_book_title,
            recommended_book_author: theme.recommended_book_author,
        };
    });
}

// Places a read book on a grid whose dates don't cover when it was read
// (books read within them go through the normal apply), spending a flashback card.
export function playFlashbackCard(
    db: Db,
    userId: string,
    userBookId: string,
    target: Target,
) {
    return db.$transaction(async (tx) => {
        const userBook = await tx.userBook.findFirst({
            where: { id: userBookId, user_id: userId },
        });
        if (!userBook) throw new HttpError(404, "Not found");
        if (userBook.status !== "read" || !userBook.read_at) {
            throw new HttpError(409, "Only read books can be placed");
        }

        const bingo = await tx.userBingo.findFirst({
            where: { id: target.bingoId, user_id: userId },
            select: {
                created_at: true,
                extended_until: true,
                template: { select: { valid_from: true, valid_until: true } },
            },
        });
        if (!bingo) throw new HttpError(404, "Not found");
        // Compared as UTC calendar dates; the app compares in the device's
        // timezone, so a book read near midnight may be judged differently:
        // at worst the card is refused, never spent for nothing.
        const utcDay = (date: Date) => new Date(date.toISOString().slice(0, 10));
        const readOn = utcDay(userBook.read_at);
        // A grid unlocked early (avant-première card) counts from the day it was added.
        const addedOn = utcDay(bingo.created_at);
        const validFrom =
            addedOn < bingo.template.valid_from
                ? addedOn
                : bingo.template.valid_from;
        const validUntil = bingo.extended_until ?? bingo.template.valid_until;
        if (readOn >= validFrom && (!validUntil || readOn <= validUntil)) {
            throw new HttpError(
                409,
                "This book was read within the grid's dates",
            );
        }

        await tx.userBook.delete({ where: { id: userBookId } });
        const cell = await completeCell(
            tx,
            userId,
            target.bingoId,
            target.position,
            {
                ...bookOf(userBook),
                book_title: userBook.book_title,
            },
        );
        await spendCard(tx, userId, "flashback", {
            used_on_user_bingo_cell_id: cell.id,
        });
        return cell;
    });
}
