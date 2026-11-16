import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestCell,
    createTestFriendship,
    createTestGrid as createGrid,
    createTestUser,
} from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;

const BOOK = {
    book_title: "Titre",
    book_author: "Autrice",
    book_rating: 4.5,
    book_note: "Privé",
};

describe("signed-out requests", () => {
    const id = randomUUID();
    it.each([
        ["get", "/bingos"],
        ["get", `/friends/${id}/bingos`],
        ["put", `/bingos/${id}/cells/0`],
        ["delete", `/bingos/${id}/cells/0`],
        ["put", `/bingos/${id}/cells/0/suggestion`],
        ["post", `/cells/${id}/move`],
        ["delete", `/cells/${id}/suggestion`],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("GET /bingos", () => {
    it("returns the caller's unarchived grids, one cell per template position", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[1]!, 1, {
            completed: true,
            ...BOOK,
        });
        const archived = await createGrid(user.id);
        await prisma.userBingo.update({
            where: { id: archived.bingoId },
            data: { is_archived: true },
        });
        await createGrid((await createTestUser()).id);

        const res = await user.agent.get("/bingos").expect(200);

        expect(res.body).toHaveLength(1);
        const [bingo] = res.body;
        expect(bingo).toMatchObject({
            id: bingoId,
            kind: "constant",
            grid_size: 12,
        });
        expect(bingo.valid_until).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(
            bingo.cells.map((cell: { position: number }) => cell.position),
        ).toEqual([0, 1, 2]);
        expect(bingo.cells[0]).toMatchObject({
            id: null,
            completed: false,
            theme: { id: themeIds[0] },
        });
        expect(bingo.cells[1]).toMatchObject({
            id: cellId,
            completed: true,
            book_rating: 4.5,
            book_note: "Privé",
            theme: { id: themeIds[1] },
        });
    });

    it("uses a grid's extension as its end date", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createGrid(user.id, {
            validUntil: new Date(Date.now() - 10 * DAY),
        });
        await prisma.userBingo.update({
            where: { id: bingoId },
            data: { extended_until: new Date("2099-01-31") },
        });

        const res = await user.agent.get("/bingos").expect(200);

        expect(res.body[0]).toMatchObject({
            valid_until: "2099-01-31",
            extended_until: "2099-01-31",
        });
    });
});

describe("GET /friends/:id/bingos", () => {
    it("shows an accepted friend's grids, without their private notes", async () => {
        const user = await createSignedInUser();
        const friend = await createTestUser();
        await createTestFriendship(user.id, friend.id);
        const { bingoId, themeIds } = await createGrid(friend.id);
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            ...BOOK,
        });

        const res = await user.agent
            .get(`/friends/${friend.id}/bingos`)
            .expect(200);

        expect(res.body[0].cells[0]).toMatchObject({
            completed: true,
            book_title: "Titre",
        });
        expect(JSON.stringify(res.body)).not.toContain("book_note");
    });

    it("refuses a pending friend or a stranger", async () => {
        const user = await createSignedInUser();
        const pending = await createTestUser();
        await createTestFriendship(user.id, pending.id, "pending");

        await user.agent.get(`/friends/${pending.id}/bingos`).expect(404);
        await user.agent.get(`/friends/${randomUUID()}/bingos`).expect(404);
    });
});

describe("PUT /bingos/:id/cells/:position (log a book)", () => {
    it("completes the cell with the template's theme, using up pinned ideas", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        const suggested = await createTestCell(bingoId, themeIds[2]!, 2, {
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
            .put(`/bingos/${bingoId}/cells/2`)
            .send({ ...BOOK, read_at: "2026-11-01T10:00:00.000Z" })
            .expect(200);

        expect(res.body).toMatchObject({
            id: suggested,
            completed: true,
            completion_source: null,
            theme_id: themeIds[2],
            book_rating: 4.5,
            suggested_book_title: null,
            read_at: "2026-11-01T10:00:00.000Z",
        });
        expect(await prisma.userBook.count({ where: { id: idea.id } })).toBe(0);
    });

    it.each([
        { completion_source: "joker" },
        { theme_id: randomUUID() },
        { completed: false },
    ])("refuses a client-supplied %o", async (extra) => {
        const user = await createSignedInUser();
        const { bingoId } = await createGrid(user.id);

        await user.agent
            .put(`/bingos/${bingoId}/cells/0`)
            .send({ ...BOOK, ...extra })
            .expect(400);

        expect(
            await prisma.userBingoCell.count({
                where: { user_bingo_id: bingoId },
            }),
        ).toBe(0);
    });

    it("refuses another user's grid", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createGrid((await createTestUser()).id);
        await user.agent
            .put(`/bingos/${bingoId}/cells/0`)
            .send(BOOK)
            .expect(404);
    });

    it("refuses a position the template doesn't have", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createGrid(user.id, { positions: 2 });
        await user.agent
            .put(`/bingos/${bingoId}/cells/5`)
            .send(BOOK)
            .expect(404);
        await user.agent
            .put(`/bingos/${bingoId}/cells/60`)
            .send(BOOK)
            .expect(400);
    });

    it("refuses a cell already completed", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            completion_source: "joker",
        });

        await user.agent
            .put(`/bingos/${bingoId}/cells/0`)
            .send(BOOK)
            .expect(409);
    });

    it("refuses an expired grid, unless extended", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createGrid(user.id, {
            validFrom: new Date(Date.now() - 40 * DAY),
            validUntil: new Date(Date.now() - 2 * DAY),
        });

        await user.agent
            .put(`/bingos/${bingoId}/cells/0`)
            .send(BOOK)
            .expect(409);

        await prisma.userBingo.update({
            where: { id: bingoId },
            data: { extended_until: new Date(Date.now() + 10 * DAY) },
        });
        await user.agent
            .put(`/bingos/${bingoId}/cells/0`)
            .send(BOOK)
            .expect(200);
    });

    it.each([
        { book_rating: 4.3 },
        { book_rating: 6 },
        { book_note: "x".repeat(501) },
        { book_title: "  " },
        { read_at: "hier" },
    ])("refuses an invalid %o", async (invalid) => {
        const user = await createSignedInUser();
        const { bingoId } = await createGrid(user.id);
        await user.agent
            .put(`/bingos/${bingoId}/cells/0`)
            .send({ ...BOOK, ...invalid })
            .expect(400);
    });
});

describe("PUT /bingos/:id/cells/:position/suggestion", () => {
    it("pins an idea without completing the cell", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);

        const res = await user.agent
            .put(`/bingos/${bingoId}/cells/1/suggestion`)
            .send({
                suggested_book_title: "Idée",
                suggested_book_author: "Autrice",
            })
            .expect(200);

        expect(res.body).toMatchObject({
            completed: false,
            theme_id: themeIds[1],
            suggested_book_title: "Idée",
            suggested_book_author: "Autrice",
            suggested_cover_url: null,
        });
    });

    it("refuses a completed cell or another user's grid", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
        });
        const other = await createGrid((await createTestUser()).id);

        const idea = { suggested_book_title: "Idée" };
        await user.agent
            .put(`/bingos/${bingoId}/cells/0/suggestion`)
            .send(idea)
            .expect(409);
        await user.agent
            .put(`/bingos/${other.bingoId}/cells/0/suggestion`)
            .send(idea)
            .expect(404);
    });
});

describe("PATCH /cells/:id/book (edit a logged book)", () => {
    it("edits the book, nothing else, even on an expired grid", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id, {
            validFrom: new Date(Date.now() - 60 * DAY),
            validUntil: new Date(Date.now() - 10 * DAY),
        });
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            ...BOOK,
        });

        const res = await user.agent
            .patch(`/cells/${cellId}/book`)
            .send({ ...BOOK, book_note: null, book_rating: 3 })
            .expect(200);

        expect(res.body).toMatchObject({
            id: cellId,
            completed: true,
            completion_source: null,
            theme_id: themeIds[0],
            book_title: "Titre",
            book_rating: 3,
            book_note: null,
        });
    });

    it("is a 404 on someone else's cell", async () => {
        const user = await createSignedInUser();
        const owner = await createTestUser();
        const { bingoId, themeIds } = await createGrid(owner.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            ...BOOK,
        });

        await user.agent.patch(`/cells/${cellId}/book`).send(BOOK).expect(404);
        expect(
            await prisma.userBingoCell.findUnique({ where: { id: cellId } }),
        ).toMatchObject({ book_note: "Privé" });
    });

    it("is a 409 on a joker or a suggestion-only cell", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        const joker = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            completion_source: "joker",
        });
        const suggestion = await createTestCell(bingoId, themeIds[1]!, 1, {
            suggested_book_title: "Idée",
        });

        await user.agent.patch(`/cells/${joker}/book`).send(BOOK).expect(409);
        await user.agent
            .patch(`/cells/${suggestion}/book`)
            .send(BOOK)
            .expect(409);
    });

    it("refuses completion fields", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            ...BOOK,
        });

        await user.agent
            .patch(`/cells/${cellId}/book`)
            .send({ ...BOOK, completion_source: "joker" })
            .expect(400);
    });
});

describe("DELETE /bingos/:id/cells/:position", () => {
    it("unchecks the cell and puts its book back in the library", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            ...BOOK,
            read_at: new Date("2026-10-01T00:00:00.000Z"),
        });

        const res = await user.agent
            .delete(`/bingos/${bingoId}/cells/0`)
            .expect(200);

        expect(res.body.user_book).toMatchObject({
            status: "read",
            book_title: "Titre",
            book_author: "Autrice",
            book_rating: 4.5,
            book_note: "Privé",
            read_at: "2026-10-01T00:00:00.000Z",
            linked_cell_id: null,
        });
        expect(
            await prisma.userBingoCell.count({
                where: { user_bingo_id: bingoId },
            }),
        ).toBe(0);
    });

    it("loses a joker without creating a book", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            completion_source: "joker",
        });

        const res = await user.agent
            .delete(`/bingos/${bingoId}/cells/0`)
            .expect(200);

        expect(res.body).toEqual({ user_book: null });
        expect(
            await prisma.userBook.count({ where: { user_id: user.id } }),
        ).toBe(0);
    });

    it("refuses another user's cell", async () => {
        const user = await createSignedInUser();
        const other = await createGrid((await createTestUser()).id);
        await createTestCell(other.bingoId, other.themeIds[0]!, 0, {
            completed: true,
            ...BOOK,
        });

        await user.agent.delete(`/bingos/${other.bingoId}/cells/0`).expect(404);

        expect(
            await prisma.userBingoCell.count({
                where: { user_bingo_id: other.bingoId },
            }),
        ).toBe(1);
    });
});

describe("POST /cells/:id/move", () => {
    it("moves a book to another grid, in one go", async () => {
        const user = await createSignedInUser();
        const source = await createGrid(user.id);
        const target = await createGrid(user.id);
        const cellId = await createTestCell(
            source.bingoId,
            source.themeIds[0]!,
            0,
            {
                completed: true,
                ...BOOK,
            },
        );

        const res = await user.agent
            .post(`/cells/${cellId}/move`)
            .send({ user_bingo_id: target.bingoId, position: 2 })
            .expect(200);

        expect(res.body).toMatchObject({
            user_bingo_id: target.bingoId,
            position: 2,
            theme_id: target.themeIds[2],
            book_title: "Titre",
            book_note: "Privé",
            completion_source: null,
        });
        expect(
            await prisma.userBingoCell.count({ where: { id: cellId } }),
        ).toBe(0);
    });

    it("refuses a joker (moved with the joker card)", async () => {
        const user = await createSignedInUser();
        const grid = await createGrid(user.id);
        const cellId = await createTestCell(
            grid.bingoId,
            grid.themeIds[0]!,
            0,
            {
                completed: true,
                completion_source: "joker",
            },
        );

        await user.agent
            .post(`/cells/${cellId}/move`)
            .send({ user_bingo_id: grid.bingoId, position: 1 })
            .expect(409);
    });

    it("refuses another user's cell", async () => {
        const user = await createSignedInUser();
        const mine = await createGrid(user.id);
        const other = await createGrid((await createTestUser()).id);
        const cellId = await createTestCell(
            other.bingoId,
            other.themeIds[0]!,
            0,
            {
                completed: true,
                ...BOOK,
            },
        );

        await user.agent
            .post(`/cells/${cellId}/move`)
            .send({ user_bingo_id: mine.bingoId, position: 0 })
            .expect(404);
    });

    it("leaves the book in place when the target is refused", async () => {
        const user = await createSignedInUser();
        const mine = await createGrid(user.id);
        const other = await createGrid((await createTestUser()).id);
        const cellId = await createTestCell(
            mine.bingoId,
            mine.themeIds[0]!,
            0,
            {
                completed: true,
                ...BOOK,
            },
        );
        await createTestCell(mine.bingoId, mine.themeIds[1]!, 1, {
            completed: true,
            book_title: "Autre",
        });

        await user.agent
            .post(`/cells/${cellId}/move`)
            .send({ user_bingo_id: other.bingoId, position: 0 })
            .expect(404);
        await user.agent
            .post(`/cells/${cellId}/move`)
            .send({ user_bingo_id: mine.bingoId, position: 1 })
            .expect(409);

        expect(
            await prisma.userBingoCell.findUnique({ where: { id: cellId } }),
        ).toMatchObject({
            book_title: "Titre",
        });
    });
});

describe("DELETE /cells/:id/suggestion", () => {
    it("removes a suggestion-only cell", async () => {
        const user = await createSignedInUser();
        const grid = await createGrid(user.id);
        const cellId = await createTestCell(
            grid.bingoId,
            grid.themeIds[0]!,
            0,
            {
                suggested_book_title: "Idée",
            },
        );

        await user.agent.delete(`/cells/${cellId}/suggestion`).expect(204);

        expect(
            await prisma.userBingoCell.count({ where: { id: cellId } }),
        ).toBe(0);
    });

    it("refuses another user's cell", async () => {
        const user = await createSignedInUser();
        const other = await createGrid((await createTestUser()).id);
        const cellId = await createTestCell(
            other.bingoId,
            other.themeIds[0]!,
            0,
            {
                suggested_book_title: "Idée",
            },
        );

        await user.agent.delete(`/cells/${cellId}/suggestion`).expect(404);

        expect(
            await prisma.userBingoCell.count({ where: { id: cellId } }),
        ).toBe(1);
    });
});
