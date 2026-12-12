import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestCell,
    createTestGrid,
    createTestUser,
    createTestWork,
} from "./fixtures.js";

async function readWithRating(workBookId: string, rating: number | null) {
    const reader = await createTestUser();
    await prisma.userBook.create({
        data: {
            user_id: reader.id,
            status: "read",
            book_title: "Lu",
            book_rating: rating,
            book_note: "Note d'un·e autre",
            book_id: workBookId,
        },
    });
}

describe("GET /catalogue/books/:id", () => {
    it("refuses a signed-out user", async () => {
        await request(app).get(`/catalogue/books/${randomUUID()}`).expect(401);
    });

    it("answers 404 for an unknown edition", async () => {
        const user = await createSignedInUser();
        await user.agent.get(`/catalogue/books/${randomUUID()}`).expect(404);
    });

    it("returns the work with the caller's readings of all its editions only", async () => {
        const user = await createSignedInUser();
        const { workId, bookIds } = await createTestWork(2);
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
            book_rating: 4,
            book_note: "Mon avis",
            book_id: bookIds[1],
        });
        const idea = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "idea",
                book_title: "Idée",
                book_id: bookIds[0],
            },
        });
        await readWithRating(bookIds[0]!, 2);

        const res = await user.agent
            .get(`/catalogue/books/${bookIds[0]}`)
            .expect(200);

        expect(res.body).toMatchObject({
            id: workId,
            book_id: bookIds[0],
            description: "Résumé",
            my_cells: [
                {
                    id: cellId,
                    book_id: bookIds[1],
                    book_rating: 4,
                    book_note: "Mon avis",
                    user_bingo_id: bingoId,
                },
            ],
            my_user_books: [{ id: idea.id, status: "idea" }],
            community: { readers: 2, ratings: 2, average_rating: null },
        });
        expect(res.body.editions).toHaveLength(2);
        expect(JSON.stringify(res.body)).not.toContain("Note d'un·e autre");
    });

    it("shows the average rating from three rated readers, one vote each", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        // Logged twice by the caller: counts as a single 4.5.
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_rating: 4,
            book_id: bookIds[0],
        });
        await createTestCell(bingoId, themeIds[1]!, 1, {
            completed: true,
            book_rating: 5,
            book_id: bookIds[0],
        });
        await readWithRating(bookIds[0]!, 3);
        await readWithRating(bookIds[0]!, 1.5);
        await readWithRating(bookIds[0]!, null);

        const res = await user.agent
            .get(`/catalogue/books/${bookIds[0]}`)
            .expect(200);

        expect(res.body.community).toEqual({
            readers: 4,
            ratings: 3,
            average_rating: 3,
        });
    });
});

describe("PUT /catalogue/books/:id/mine", () => {
    it("refuses a signed-out user", async () => {
        await request(app)
            .put(`/catalogue/books/${randomUUID()}/mine`)
            .expect(401);
    });

    it("answers 404 for an unknown edition", async () => {
        const user = await createSignedInUser();
        await user.agent
            .put(`/catalogue/books/${randomUUID()}/mine`)
            .expect(404);
    });

    it("moves only the caller's readings of this work to the edition", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork(2);
        const other = await createTestWork();
        await prisma.book.update({
            where: { id: bookIds[1] },
            data: { title: "Poche", cover_url: "https://example.com/poche.jpg" },
        });
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Ancien titre",
            book_id: bookIds[0],
        });
        const otherWorkCell = await createTestCell(bingoId, themeIds[1]!, 1, {
            completed: true,
            book_title: "Autre",
            book_id: other.bookIds[0],
        });
        const mine = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "idea",
                book_title: "Idée",
                book_id: bookIds[0],
            },
        });
        const stranger = await createTestUser();
        const theirs = await prisma.userBook.create({
            data: {
                user_id: stranger.id,
                status: "read",
                book_title: "Lu",
                book_id: bookIds[0],
            },
        });

        const res = await user.agent
            .put(`/catalogue/books/${bookIds[1]}/mine`)
            .expect(200);

        expect(res.body).toEqual({ cells: 1, user_books: 1 });
        const cell = await prisma.userBingoCell.findUniqueOrThrow({
            where: { id: cellId },
        });
        expect(cell).toMatchObject({
            book_id: bookIds[1],
            book_title: "Poche",
            cover_url: "https://example.com/poche.jpg",
        });
        const ids = async (id: string) =>
            (await prisma.userBook.findUniqueOrThrow({ where: { id } })).book_id;
        expect(await ids(mine.id)).toBe(bookIds[1]);
        expect(await ids(theirs.id)).toBe(bookIds[0]);
        const untouched = await prisma.userBingoCell.findUniqueOrThrow({
            where: { id: otherWorkCell },
        });
        expect(untouched.book_id).toBe(other.bookIds[0]);
    });
});

describe("one rating and note per work", () => {
    async function readTwice() {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork(2);
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const first = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
            book_rating: 4,
            book_note: "Mon avis",
            book_id: bookIds[0],
        });
        return { user, bookIds, bingoId, themeIds, first };
    }

    it("starts a new reading of the work with its rating and note", async () => {
        const { user, bookIds, bingoId } = await readTwice();

        const res = await user.agent
            .put(`/bingos/${bingoId}/cells/1`)
            .send({ book_id: bookIds[1], book_title: "Lu", book_note: null })
            .expect(200);

        expect(res.body).toMatchObject({ book_rating: 4, book_note: "Mon avis" });
    });

    it("copies an edit onto the caller's other readings of the work, ideas aside", async () => {
        const { user, bookIds, bingoId, themeIds, first } = await readTwice();
        const second = await createTestCell(bingoId, themeIds[1]!, 1, {
            completed: true,
            book_title: "Lu",
            book_id: bookIds[1],
        });
        const read = await prisma.userBook.create({
            data: { user_id: user.id, status: "read", book_title: "Lu", book_id: bookIds[0] },
        });
        const idea = await prisma.userBook.create({
            data: { user_id: user.id, status: "idea", book_title: "Idée", book_id: bookIds[0] },
        });
        const stranger = await createTestUser();
        const theirs = await prisma.userBook.create({
            data: { user_id: stranger.id, status: "read", book_title: "Lu", book_rating: 2, book_id: bookIds[0] },
        });

        await user.agent
            .patch(`/cells/${first}/book`)
            .send({ book_id: bookIds[0], book_title: "Lu", book_rating: 5, book_note: "Relu" })
            .expect(200);

        const cell = await prisma.userBingoCell.findUniqueOrThrow({ where: { id: second } });
        expect(cell.book_rating?.toNumber()).toBe(5);
        expect(cell.book_note).toBe("Relu");
        const rating = async (id: string) =>
            (await prisma.userBook.findUniqueOrThrow({ where: { id } })).book_rating?.toNumber() ?? null;
        expect(await rating(read.id)).toBe(5);
        expect(await rating(idea.id)).toBeNull();
        expect(await rating(theirs.id)).toBe(2);
    });

    it("clears the pair everywhere, leaving readings already in sync untouched", async () => {
        const { user, bookIds, bingoId, themeIds, first } = await readTwice();
        const rated = await createTestCell(bingoId, themeIds[1]!, 1, {
            completed: true,
            book_title: "Lu",
            book_rating: 4,
            book_note: "Mon avis",
            book_id: bookIds[1],
        });
        const blank = await prisma.userBook.create({
            data: { user_id: user.id, status: "read", book_title: "Lu", book_id: bookIds[0] },
        });

        await user.agent
            .patch(`/cells/${first}/book`)
            .send({ book_id: bookIds[0], book_title: "Lu", book_rating: null, book_note: null })
            .expect(200);

        const cell = await prisma.userBingoCell.findUniqueOrThrow({ where: { id: rated } });
        expect(cell.book_rating).toBeNull();
        expect(cell.book_note).toBeNull();
        const untouched = await prisma.userBook.findUniqueOrThrow({ where: { id: blank.id } });
        expect(untouched.updated_at).toEqual(blank.updated_at);
    });
});

describe("PUT /catalogue/books/:id/my-rating", () => {
    it("refuses a signed-out user", async () => {
        await request(app)
            .put(`/catalogue/books/${randomUUID()}/my-rating`)
            .send({ book_rating: 4 })
            .expect(401);
    });

    it("refuses a work the caller hasn't read, and an invalid rating", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork();
        await user.agent
            .put(`/catalogue/books/${bookIds[0]}/my-rating`)
            .send({ book_rating: 4 })
            .expect(409);
        await user.agent
            .put(`/catalogue/books/${bookIds[0]}/my-rating`)
            .send({ book_rating: 4.2 })
            .expect(400);
    });

    it("rates all the caller's readings of the work", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork(2);
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
            book_id: bookIds[1],
        });

        await user.agent
            .put(`/catalogue/books/${bookIds[0]}/my-rating`)
            .send({ book_rating: 0.5 })
            .expect(200);

        const cell = await prisma.userBingoCell.findUniqueOrThrow({ where: { id: cellId } });
        expect(cell.book_rating?.toNumber()).toBe(0.5);
    });
});
