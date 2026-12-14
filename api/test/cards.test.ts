import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestCell,
    createTestGrid,
    createTestTheme,
    createTestUser,
    ensureCardCatalogue,
    giveTestCard,
} from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

const cardStatus = async (id: string) =>
    (await prisma.userCard.findUniqueOrThrow({ where: { id } })).status;

describe("signed-out requests", () => {
    it.each([
        ["get", "/me/cards"],
        ["post", "/cards/joker/use"],
        ["post", "/cards/joker/move"],
        ["post", "/cards/reco/use"],
        ["post", "/cards/flashback/play"],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("POST /cards/joker/use", () => {
    it("completes the cell with a joker, the template's theme, spending one card", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const card = await giveTestCard(user.id, "joker");
        const suggested = await createTestCell(bingoId, themeIds[1]!, 1, {
            suggested_book_title: "Idée",
        });
        const idea = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "idea",
                book_title: "Idée",
                linked_cell_id: suggested,
            },
        });

        const res = await user.agent
            .post("/cards/joker/use")
            .send({ user_bingo_id: bingoId, position: 1 })
            .expect(200);

        expect(res.body).toMatchObject({
            id: suggested,
            completed: true,
            completion_source: "joker",
            theme_id: themeIds[1],
            book_title: null,
            suggested_book_title: null,
        });
        expect(
            await prisma.userCard.findUniqueOrThrow({ where: { id: card.id } }),
        ).toMatchObject({
            status: "used",
            used_on_user_bingo_cell_id: suggested,
        });
        expect(await prisma.userBook.count({ where: { id: idea.id } })).toBe(0);
    });

    it("refuses without a card, leaving the cell empty", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        await ensureCardCatalogue();

        await user.agent
            .post("/cards/joker/use")
            .send({ user_bingo_id: bingoId, position: 0 })
            .expect(409, { error: "No joker card available" });

        expect(
            await prisma.userBingoCell.count({
                where: { user_bingo_id: bingoId },
            }),
        ).toBe(0);
    });

    it("refuses a completed cell, an expired grid or another user's grid, without spending", async () => {
        const user = await createSignedInUser();
        const card = await giveTestCard(user.id, "joker");
        const mine = await createTestGrid(user.id);
        await createTestCell(mine.bingoId, mine.themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
        });
        const expired = await createTestGrid(user.id, {
            validFrom: daysFromNow(-40),
            validUntil: daysFromNow(-2),
        });
        const theirs = await createTestGrid((await createTestUser()).id);

        const play = (bingoId: string) =>
            user.agent
                .post("/cards/joker/use")
                .send({ user_bingo_id: bingoId, position: 0 });
        await play(mine.bingoId).expect(409);
        await play(expired.bingoId).expect(409);
        await play(theirs.bingoId).expect(404);

        expect(await cardStatus(card.id)).toBe("available");
    });

    it("never spends the same card twice when played at once", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        await giveTestCard(user.id, "joker");

        const results = await Promise.all(
            [0, 1].map((position) =>
                user.agent
                    .post("/cards/joker/use")
                    .send({ user_bingo_id: bingoId, position }),
            ),
        );

        expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
        expect(
            await prisma.userBingoCell.count({
                where: { user_bingo_id: bingoId, completed: true },
            }),
        ).toBe(1);
    });

    it("spends two different cards for two plays at once", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        await giveTestCard(user.id, "joker");
        await giveTestCard(user.id, "joker");

        const results = await Promise.all(
            [0, 1].map((position) =>
                user.agent
                    .post("/cards/joker/use")
                    .send({ user_bingo_id: bingoId, position }),
            ),
        );

        expect(results.map((res) => res.status)).toEqual([200, 200]);
        expect(
            await prisma.userCard.count({
                where: { user_id: user.id, status: "used" },
            }),
        ).toBe(2);
    });
});

describe("POST /cards/joker/move", () => {
    async function jokerCell(userId: string) {
        const grid = await createTestGrid(userId);
        const card = await giveTestCard(userId, "joker");
        const cellId = await createTestCell(
            grid.bingoId,
            grid.themeIds[0]!,
            0,
            {
                completed: true,
                completion_source: "joker",
            },
        );
        await prisma.userCard.update({
            where: { id: card.id },
            data: { status: "used", used_on_user_bingo_cell_id: cellId },
        });
        return { ...grid, cellId, cardId: card.id };
    }

    it("moves the joker to another cell, its card following it", async () => {
        const user = await createSignedInUser();
        const source = await jokerCell(user.id);
        const target = await createTestGrid(user.id);

        const res = await user.agent
            .post("/cards/joker/move")
            .send({
                source_cell_id: source.cellId,
                user_bingo_id: target.bingoId,
                position: 2,
            })
            .expect(200);

        expect(res.body).toMatchObject({
            user_bingo_id: target.bingoId,
            position: 2,
            theme_id: target.themeIds[2],
            completion_source: "joker",
        });
        expect(
            await prisma.userBingoCell.count({ where: { id: source.cellId } }),
        ).toBe(0);
        expect(
            await prisma.userCard.findUniqueOrThrow({
                where: { id: source.cardId },
            }),
        ).toMatchObject({
            used_on_user_bingo_cell_id: res.body.id,
        });
    });

    it("refuses a cell completed with a book, or another user's joker", async () => {
        const user = await createSignedInUser();
        const grid = await createTestGrid(user.id);
        const book = await createTestCell(grid.bingoId, grid.themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
        });
        const theirs = await jokerCell((await createTestUser()).id);

        await user.agent
            .post("/cards/joker/move")
            .send({
                source_cell_id: book,
                user_bingo_id: grid.bingoId,
                position: 1,
            })
            .expect(409);
        await user.agent
            .post("/cards/joker/move")
            .send({
                source_cell_id: theirs.cellId,
                user_bingo_id: grid.bingoId,
                position: 1,
            })
            .expect(404);
    });

    it("leaves the joker in place when the target is refused", async () => {
        const user = await createSignedInUser();
        const source = await jokerCell(user.id);
        await createTestCell(source.bingoId, source.themeIds[1]!, 1, {
            completed: true,
            book_title: "Lu",
        });

        await user.agent
            .post("/cards/joker/move")
            .send({
                source_cell_id: source.cellId,
                user_bingo_id: source.bingoId,
                position: 1,
            })
            .expect(409);

        expect(
            await prisma.userBingoCell.count({ where: { id: source.cellId } }),
        ).toBe(1);
    });
});

describe("POST /cards/reco/use", () => {
    it("reveals the theme's recommendation, spending a reco card", async () => {
        const user = await createSignedInUser();
        const themeId = await createTestTheme("genre", {
            recommended_book_title: "Conseil",
            recommended_book_author: "Autrice",
        });
        const card = await giveTestCard(user.id, "reco");

        const res = await user.agent
            .post("/cards/reco/use")
            .send({ theme_id: themeId })
            .expect(200);

        expect(res.body).toEqual({
            theme_label: expect.any(String),
            recommended_book_title: "Conseil",
            recommended_book_author: "Autrice",
        });
        expect(
            await prisma.userCard.findUniqueOrThrow({ where: { id: card.id } }),
        ).toMatchObject({
            status: "used",
            used_on_theme_id: themeId,
        });
    });

    it("refuses a theme without recommendation, or an unknown one, without spending", async () => {
        const user = await createSignedInUser();
        const card = await giveTestCard(user.id, "reco");
        const themeId = await createTestTheme();

        await user.agent
            .post("/cards/reco/use")
            .send({ theme_id: themeId })
            .expect(409);
        await user.agent
            .post("/cards/reco/use")
            .send({ theme_id: randomUUID() })
            .expect(404);

        expect(await cardStatus(card.id)).toBe("available");
    });

    it("refuses without a reco card", async () => {
        const user = await createSignedInUser();
        await ensureCardCatalogue();
        const themeId = await createTestTheme("genre", {
            recommended_book_title: "Conseil",
        });

        await user.agent
            .post("/cards/reco/use")
            .send({ theme_id: themeId })
            .expect(409);
    });
});

describe("POST /cards/flashback/play", () => {
    // A grid valid from 10 days ago to 20 days from now.
    const currentGrid = (userId: string) =>
        createTestGrid(userId, {
            validFrom: daysFromNow(-10),
            validUntil: daysFromNow(20),
        });

    const readBook = (userId: string, readAt: Date) =>
        prisma.userBook.create({
            data: {
                user_id: userId,
                status: "read",
                book_title: "Ancien",
                book_note: "Note",
                book_rating: 4,
                read_at: readAt,
            },
        });

    it("places a book read before the grid, spending the card", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await currentGrid(user.id);
        const book = await readBook(user.id, daysFromNow(-100));
        const card = await giveTestCard(user.id, "flashback");

        const res = await user.agent
            .post("/cards/flashback/play")
            .send({
                user_book_id: book.id,
                user_bingo_id: bingoId,
                position: 0,
            })
            .expect(200);

        expect(res.body).toMatchObject({
            completed: true,
            completion_source: null,
            theme_id: themeIds[0],
            book_title: "Ancien",
            book_note: "Note",
            book_rating: 4,
        });
        expect(await prisma.userBook.count({ where: { id: book.id } })).toBe(0);
        expect(
            await prisma.userCard.findUniqueOrThrow({ where: { id: card.id } }),
        ).toMatchObject({
            status: "used",
            used_on_user_bingo_cell_id: res.body.id,
        });
    });

    it("completes a cell holding a suggestion", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await currentGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            suggested_book_title: "Idée",
        });
        const book = await readBook(user.id, daysFromNow(-100));
        await giveTestCard(user.id, "flashback");

        const res = await user.agent
            .post("/cards/flashback/play")
            .send({
                user_book_id: book.id,
                user_bingo_id: bingoId,
                position: 0,
            })
            .expect(200);

        expect(res.body).toMatchObject({
            id: cellId,
            suggested_book_title: null,
            book_title: "Ancien",
        });
    });

    it("refuses a book read within the grid's dates, an idea, or another user's book", async () => {
        const user = await createSignedInUser();
        const card = await giveTestCard(user.id, "flashback");
        const { bingoId } = await currentGrid(user.id);
        const recent = await readBook(user.id, daysFromNow(-1));
        const idea = await prisma.userBook.create({
            data: { user_id: user.id, status: "idea", book_title: "Idée" },
        });
        const theirs = await readBook(
            (await createTestUser()).id,
            daysFromNow(-100),
        );

        const play = (userBookId: string) =>
            user.agent
                .post("/cards/flashback/play")
                .send({
                    user_book_id: userBookId,
                    user_bingo_id: bingoId,
                    position: 0,
                });
        await play(recent.id).expect(409);
        await play(idea.id).expect(409);
        await play(theirs.id).expect(404);

        expect(await cardStatus(card.id)).toBe("available");
    });

    it("on a grid unlocked early, refuses a book read since it was added and places one read before", async () => {
        const user = await createSignedInUser();
        const card = await giveTestCard(user.id, "flashback");
        const { bingoId } = await createTestGrid(user.id, {
            validFrom: daysFromNow(10),
            validUntil: daysFromNow(40),
        });
        const sinceAdded = await readBook(user.id, new Date());
        const beforeAdded = await readBook(user.id, daysFromNow(-2));

        const play = (userBookId: string) =>
            user.agent
                .post("/cards/flashback/play")
                .send({
                    user_book_id: userBookId,
                    user_bingo_id: bingoId,
                    position: 0,
                });
        await play(sinceAdded.id).expect(409, {
            error: "This book was read within the grid's dates",
        });
        expect(await cardStatus(card.id)).toBe("available");

        await play(beforeAdded.id).expect(200);
        expect(await cardStatus(card.id)).toBe("used");
    });

    it("refuses an expired grid or a completed cell, keeping the book", async () => {
        const user = await createSignedInUser();
        await giveTestCard(user.id, "flashback");
        const expired = await createTestGrid(user.id, {
            validFrom: daysFromNow(-40),
            validUntil: daysFromNow(-2),
        });
        const current = await currentGrid(user.id);
        await createTestCell(current.bingoId, current.themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
        });
        const book = await readBook(user.id, daysFromNow(-100));

        await user.agent
            .post("/cards/flashback/play")
            .send({
                user_book_id: book.id,
                user_bingo_id: expired.bingoId,
                position: 0,
            })
            .expect(409);
        await user.agent
            .post("/cards/flashback/play")
            .send({
                user_book_id: book.id,
                user_bingo_id: current.bingoId,
                position: 0,
            })
            .expect(409);

        expect(await prisma.userBook.count({ where: { id: book.id } })).toBe(1);
    });

    it("refuses without a flashback card, keeping the book", async () => {
        const user = await createSignedInUser();
        await ensureCardCatalogue();
        const { bingoId } = await currentGrid(user.id);
        const book = await readBook(user.id, daysFromNow(-100));

        await user.agent
            .post("/cards/flashback/play")
            .send({
                user_book_id: book.id,
                user_bingo_id: bingoId,
                position: 0,
            })
            .expect(409, { error: "No flashback card available" });

        expect(await prisma.userBook.count({ where: { id: book.id } })).toBe(1);
    });
});

describe("GET /me/cards", () => {
    it("lists the caller's cards with what each used one was spent on", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        await giveTestCard(user.id, "joker");
        await giveTestCard(user.id, "reco");
        await giveTestCard((await createTestUser()).id, "joker");
        const cell = await user.agent
            .post("/cards/joker/use")
            .send({ user_bingo_id: bingoId, position: 0 })
            .expect(200);

        const res = await user.agent.get("/me/cards").expect(200);

        expect(res.body).toHaveLength(2);
        expect(res.body).toContainEqual(
            expect.objectContaining({
                status: "used",
                card_type: expect.objectContaining({ code: "joker" }),
                used_on_user_bingo_cell_id: cell.body.id,
                used_on_cell: {
                    position: 0,
                    theme_label: expect.any(String),
                    bingo_title: expect.any(String),
                },
                used_on_theme: null,
                used_on_grid: null,
            }),
        );
        expect(res.body).toContainEqual(
            expect.objectContaining({
                status: "available",
                card_type: expect.objectContaining({ code: "reco" }),
            }),
        );
    });
});
