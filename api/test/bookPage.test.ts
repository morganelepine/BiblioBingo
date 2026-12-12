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
