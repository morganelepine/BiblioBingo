import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestBingo,
    createTestCell,
    createTestTheme,
    createTestUser,
    createTestWork,
} from "./fixtures.js";

type CellData = Parameters<typeof createTestCell>[3];

async function readFor(themeId: string, data: CellData, userId?: string) {
    const readerId = userId ?? (await createTestUser()).id;
    const { userBingoId } = await createTestBingo(readerId);
    await createTestCell(userBingoId, themeId, 0, { completed: true, ...data });
    return readerId;
}

describe("GET /catalogue/themes/:id/books", () => {
    it("refuses a signed-out user", async () => {
        await request(app)
            .get(`/catalogue/themes/${randomUUID()}/books`)
            .expect(401);
    });

    it("returns a book as soon as one other reader logged it, anonymously", async () => {
        const user = await createSignedInUser();
        const themeId = await createTestTheme();
        const { workId, bookIds } = await createTestWork();
        const readerId = await readFor(themeId, {
            book_id: bookIds[0],
            book_rating: 4,
            book_note: "Avis privé",
        });

        const res = await user.agent
            .get(`/catalogue/themes/${themeId}/books`)
            .expect(200);

        expect(res.body).toHaveLength(1);
        expect(res.body[0]).toMatchObject({
            work_id: workId,
            book_id: bookIds[0],
            average_rating: 4,
        });
        const body = JSON.stringify(res.body);
        expect(body).not.toContain("Avis privé");
        expect(body).not.toContain(readerId);
    });

    it("leaves out the caller's readings, other themes, jokers, free text and empty cells", async () => {
        const user = await createSignedInUser();
        const themeId = await createTestTheme();
        const { bookIds } = await createTestWork();
        await readFor(themeId, { book_id: bookIds[0] }, user.id);
        await readFor(await createTestTheme(), { book_id: bookIds[0] });
        await readFor(themeId, { completion_source: "joker" });
        await readFor(themeId, { book_title: "Saisi à la main" });
        await readFor(themeId, { book_id: bookIds[0], completed: false });

        const res = await user.agent
            .get(`/catalogue/themes/${themeId}/books`)
            .expect(200);

        expect(res.body).toEqual([]);
    });

    it("adds the ideas pinned on others' cells, after the books read", async () => {
        const user = await createSignedInUser();
        const themeId = await createTestTheme();
        const read = await createTestWork();
        const idea = await createTestWork();
        const mine = await createTestWork();
        const pin = (bookId: string) => ({
            completed: false,
            suggested_book_id: bookId,
            suggested_book_title: "Idée",
        });
        // Planned by two readers, still after the book one reader finished.
        await readFor(themeId, pin(idea.bookIds[0]!));
        await readFor(themeId, pin(idea.bookIds[0]!));
        await readFor(themeId, { book_id: read.bookIds[0] });
        await readFor(themeId, pin(read.bookIds[0]!));
        await readFor(themeId, pin(mine.bookIds[0]!), user.id);

        const res = await user.agent
            .get(`/catalogue/themes/${themeId}/books`)
            .expect(200);

        expect(
            res.body.map((book: { work_id: string; is_read: boolean }) => [
                book.work_id,
                book.is_read,
            ]),
        ).toEqual([
            [read.workId, true],
            [idea.workId, false],
        ]);
    });

    it("groups editions, counts each reader once and puts the most read first", async () => {
        const user = await createSignedInUser();
        const themeId = await createTestTheme();
        const popular = await createTestWork(2);
        const reread = await createTestWork();
        await readFor(themeId, { book_id: popular.bookIds[0], book_rating: 2 });
        await readFor(themeId, { book_id: popular.bookIds[1], book_rating: 3 });
        const rereader = await createTestUser();
        for (let i = 0; i < 3; i++) {
            await readFor(
                themeId,
                { book_id: reread.bookIds[0], book_rating: 5 },
                rereader.id,
            );
        }
        // The average is the book page's: every reading, not only this theme's.
        const elsewhere = await createTestUser();
        await prisma.userBook.create({
            data: {
                user_id: elsewhere.id,
                status: "read",
                book_title: "Lu",
                book_rating: 4,
                book_id: popular.bookIds[0],
            },
        });

        const res = await user.agent
            .get(`/catalogue/themes/${themeId}/books`)
            .expect(200);

        expect(
            res.body.map((book: { work_id: string; average_rating: number }) => [
                book.work_id,
                book.average_rating,
            ]),
        ).toEqual([
            [popular.workId, 3],
            [reread.workId, 5],
        ]);
    });
});
