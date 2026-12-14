import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestCell,
    createTestFriendship,
    createTestGrid,
    createTestUser,
} from "./fixtures.js";

const BOOK = { book_title: "Titre", book_author: "Autrice", book_note: "Privé" };

function createUserBook(
    userId: string,
    data: { status?: "read" | "idea"; linked_cell_id?: string } = {},
) {
    return prisma.userBook.create({
        data: { ...BOOK, status: "read", ...data, user_id: userId },
    });
}

describe("signed-out requests", () => {
    const id = randomUUID();
    it.each([
        ["get", "/books"],
        ["get", "/user-books"],
        ["get", `/friends/${id}/books`],
        ["get", `/friends/${id}/user-books`],
        ["post", "/user-books"],
        ["patch", `/user-books/${id}`],
        ["delete", `/user-books/${id}`],
        ["post", `/user-books/${id}/apply`],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("GET /books", () => {
    it("lists the books logged on the caller's grids, newest read first", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const older = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            ...BOOK,
            book_rating: 3.5,
            read_at: new Date("2026-01-01T00:00:00Z"),
        });
        const newer = await createTestCell(bingoId, themeIds[1]!, 1, {
            completed: true,
            book_title: "Récent",
            read_at: new Date("2026-06-01T00:00:00Z"),
        });
        await createTestCell(bingoId, themeIds[2]!, 2, { completed: true, completion_source: "joker" });
        const other = await createTestGrid((await createTestUser()).id);
        await createTestCell(other.bingoId, other.themeIds[0]!, 0, { completed: true, ...BOOK });

        const res = await user.agent.get("/books").expect(200);

        expect(res.body.map((entry: { user_bingo_cell_id: string }) => entry.user_bingo_cell_id)).toEqual([
            newer,
            older,
        ]);
        const theme = await prisma.theme.findUniqueOrThrow({ where: { id: themeIds[0]! } });
        expect(res.body[1]).toEqual({
            book: null,
            user_bingo_cell_id: older,
            user_bingo_id: bingoId,
            user_bingo_title: expect.any(String),
            book_id: null,
            book_title: "Titre",
            book_author: "Autrice",
            book_rating: 3.5,
            book_note: "Privé",
            cover_url: null,
            read_at: "2026-01-01T00:00:00.000Z",
            theme_label: theme.label,
            theme_category: theme.category,
        });
    });

    it("shows an accepted friend's books without their notes, not a pending friend's", async () => {
        const user = await createSignedInUser();
        const friend = await createTestUser();
        const pending = await createTestUser();
        await createTestFriendship(friend.id, user.id);
        await createTestFriendship(user.id, pending.id, "pending");
        const { bingoId, themeIds } = await createTestGrid(friend.id);
        await createTestCell(bingoId, themeIds[0]!, 0, { completed: true, ...BOOK });

        const res = await user.agent.get(`/friends/${friend.id}/books`).expect(200);

        expect(res.body).toMatchObject([{ book_title: "Titre" }]);
        expect(res.body[0]).not.toHaveProperty("book_note");
        await user.agent.get(`/friends/${pending.id}/books`).expect(404);
    });
});

describe("GET /user-books", () => {
    it("lists only the caller's library books", async () => {
        const user = await createSignedInUser();
        const mine = await createUserBook(user.id);
        await createUserBook((await createTestUser()).id);

        const res = await user.agent.get("/user-books").expect(200);

        expect(res.body).toMatchObject([{ id: mine.id, book_note: "Privé", status: "read" }]);
    });

    it("shows an accepted friend's library without notes, not a stranger's", async () => {
        const user = await createSignedInUser();
        const friend = await createTestUser();
        await createTestFriendship(user.id, friend.id);
        await createUserBook(friend.id, { status: "idea" });

        const res = await user.agent.get(`/friends/${friend.id}/user-books`).expect(200);

        expect(res.body).toMatchObject([{ status: "idea", book_title: "Titre" }]);
        expect(res.body[0]).not.toHaveProperty("book_note");
        await user.agent.get(`/friends/${randomUUID()}/user-books`).expect(404);
    });
});

describe("POST /user-books", () => {
    it("adds a read book to the caller's library", async () => {
        const user = await createSignedInUser();

        const res = await user.agent
            .post("/user-books")
            .send({ ...BOOK, status: "read", book_rating: 5, read_at: "2026-11-01T00:00:00.000Z" })
            .expect(201);

        expect(res.body).toMatchObject({ status: "read", book_rating: 5, linked_cell_id: null });
        const created = await prisma.userBook.findUniqueOrThrow({ where: { id: res.body.id } });
        expect(created.user_id).toBe(user.id);
    });

    it.each([
        { status: "idea", book_rating: 4 },
        { status: "idea", read_at: "2026-11-01T00:00:00.000Z" },
        { status: "read", user_id: randomUUID() },
        { status: "read", linked_cell_id: randomUUID() },
        { status: "lu" },
    ])("refuses %o", async (invalid) => {
        const user = await createSignedInUser();
        await user.agent.post("/user-books").send({ ...BOOK, ...invalid }).expect(400);
        expect(await prisma.userBook.count({ where: { user_id: user.id } })).toBe(0);
    });
});

describe("PATCH /user-books/:id", () => {
    it("edits the caller's book", async () => {
        const user = await createSignedInUser();
        const book = await createUserBook(user.id);

        const res = await user.agent
            .patch(`/user-books/${book.id}`)
            .send({ book_title: "Nouveau titre", book_note: null })
            .expect(200);

        expect(res.body).toMatchObject({ book_title: "Nouveau titre", book_author: null, book_note: null });
    });

    it("refuses another user's book, a status change, or a rated idea", async () => {
        const user = await createSignedInUser();
        const others = await createUserBook((await createTestUser()).id);
        const idea = await createUserBook(user.id, { status: "idea" });

        await user.agent.patch(`/user-books/${others.id}`).send(BOOK).expect(404);
        await user.agent.patch(`/user-books/${idea.id}`).send({ ...BOOK, status: "read" }).expect(400);
        await user.agent.patch(`/user-books/${idea.id}`).send({ ...BOOK, book_rating: 3 }).expect(400);
        expect((await prisma.userBook.findUniqueOrThrow({ where: { id: others.id } })).book_title).toBe("Titre");
    });
});

describe("DELETE /user-books/:id", () => {
    it("deletes an idea and unpins it from its cell", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, { suggested_book_title: "Titre" });
        const idea = await createUserBook(user.id, { status: "idea", linked_cell_id: cellId });

        const res = await user.agent.delete(`/user-books/${idea.id}`).expect(200);

        expect(res.body).toEqual({ cleared_cell_id: cellId });
        expect(await prisma.userBingoCell.count({ where: { id: cellId } })).toBe(0);
        expect(await prisma.userBook.count({ where: { id: idea.id } })).toBe(0);
    });

    it("refuses another user's book", async () => {
        const user = await createSignedInUser();
        const others = await createUserBook((await createTestUser()).id);

        await user.agent.delete(`/user-books/${others.id}`).expect(404);

        expect(await prisma.userBook.count({ where: { id: others.id } })).toBe(1);
    });
});

describe("POST /user-books/:id/apply", () => {
    it("completes the cell with a read book, which leaves the library", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const book = await createUserBook(user.id);

        const res = await user.agent
            .post(`/user-books/${book.id}/apply`)
            .send({ user_bingo_id: bingoId, position: 1 })
            .expect(200);

        expect(res.body).toMatchObject({
            cell: { completed: true, theme_id: themeIds[1], book_title: "Titre", book_note: "Privé" },
            user_book: null,
        });
        expect(await prisma.userBook.count({ where: { id: book.id } })).toBe(0);
    });

    it("keeps the book in the library when the cell is refused", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, { completed: true, book_title: "Déjà là" });
        const book = await createUserBook(user.id);

        await user.agent
            .post(`/user-books/${book.id}/apply`)
            .send({ user_bingo_id: bingoId, position: 0 })
            .expect(409);

        expect(await prisma.userBook.count({ where: { id: book.id } })).toBe(1);
    });

    it("suggests an idea on the cell, moving it from its previous one", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        const idea = await createUserBook(user.id, { status: "idea" });

        const first = await user.agent
            .post(`/user-books/${idea.id}/apply`)
            .send({ user_bingo_id: bingoId, position: 0 })
            .expect(200);
        expect(first.body).toMatchObject({
            cell: { completed: false, suggested_book_title: "Titre", suggested_book_author: "Autrice" },
            user_book: { id: idea.id, linked_cell_id: first.body.cell.id },
        });

        const second = await user.agent
            .post(`/user-books/${idea.id}/apply`)
            .send({ user_bingo_id: bingoId, position: 2 })
            .expect(200);

        expect(second.body.user_book.linked_cell_id).toBe(second.body.cell.id);
        expect(await prisma.userBingoCell.count({ where: { id: first.body.cell.id } })).toBe(0);
    });

    it("refuses to suggest an idea on a completed cell", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, { completed: true, book_title: "Lu" });
        const idea = await createUserBook(user.id, { status: "idea" });

        await user.agent
            .post(`/user-books/${idea.id}/apply`)
            .send({ user_bingo_id: bingoId, position: 0 })
            .expect(409);
    });

    it("refuses another user's book, or another user's grid", async () => {
        const user = await createSignedInUser();
        const mine = await createTestGrid(user.id);
        const otherUser = await createTestUser();
        const theirs = await createTestGrid(otherUser.id);
        const othersBook = await createUserBook(otherUser.id);
        const myBook = await createUserBook(user.id);

        await user.agent
            .post(`/user-books/${othersBook.id}/apply`)
            .send({ user_bingo_id: mine.bingoId, position: 0 })
            .expect(404);
        await user.agent
            .post(`/user-books/${myBook.id}/apply`)
            .send({ user_bingo_id: theirs.bingoId, position: 0 })
            .expect(404);
        expect(await prisma.userBook.count({ where: { id: { in: [othersBook.id, myBook.id] } } })).toBe(2);
    });
});
