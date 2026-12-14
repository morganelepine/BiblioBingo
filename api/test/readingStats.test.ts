import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestCell,
    createTestFriendship,
    createTestGenre,
    createTestGrid,
    createTestUser,
    createTestWork,
} from "./fixtures.js";

const YEAR = 2025;
const IN_YEAR = new Date(Date.UTC(YEAR, 5, 1));

function readUserBook(
    userId: string,
    bookId: string,
    {
        status = "read",
        read_at = IN_YEAR,
    }: { status?: "read" | "idea"; read_at?: Date } = {},
) {
    return prisma.userBook.create({
        data: {
            user_id: userId,
            book_id: bookId,
            book_title: "Titre",
            status,
            // Only a read book has a date.
            read_at: status === "read" ? read_at : null,
        },
    });
}

// Only this test's genres: the test branch may hold real ones.
const testGenres = (body: { code: string }[]) =>
    body.filter(({ code }) => code.startsWith("test-"));

describe("GET /reading-genres", () => {
    it("refuses a signed-out user", async () => {
        await request(app).get(`/reading-genres?year=${YEAR}`).expect(401);
    });

    it("refuses a missing year", async () => {
        const user = await createSignedInUser();
        await user.agent.get("/reading-genres").expect(400);
    });

    it("counts each work the caller finished that year once per genre, most read first", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        const twice = await createTestWork(2);
        const once = await createTestWork();
        const idea = await createTestWork();
        const othersRead = await createTestWork();
        const lastYear = await createTestWork();
        await createTestGenre("Polar", [twice.workId, once.workId]);
        await createTestGenre("Cosy", [twice.workId, othersRead.workId]);
        await createTestGenre("Fantasy", [idea.workId, lastYear.workId]);

        // The same work in a grid and in the library, on two editions.
        const { bingoId, themeIds } = await createTestGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_id: twice.bookIds[0],
            read_at: IN_YEAR,
        });
        await readUserBook(user.id, twice.bookIds[1]!);
        await readUserBook(user.id, once.bookIds[0]!);
        await readUserBook(user.id, idea.bookIds[0]!, { status: "idea" });
        await readUserBook(user.id, lastYear.bookIds[0]!, {
            read_at: new Date(Date.UTC(YEAR - 1, 11, 31)),
        });
        await readUserBook(other.id, othersRead.bookIds[0]!);

        const res = await user.agent
            .get(`/reading-genres?year=${YEAR}`)
            .expect(200);

        expect(testGenres(res.body)).toEqual([
            { code: expect.any(String), label: "Polar", count: 2 },
            { code: expect.any(String), label: "Cosy", count: 1 },
        ]);
    });
});

describe("GET /friends/:id/reading-genres", () => {
    async function friendWhoReadPolar() {
        const friend = await createTestUser();
        const work = await createTestWork();
        await createTestGenre("Polar", [work.workId]);
        await readUserBook(friend.id, work.bookIds[0]!);
        return friend;
    }

    it("shows an accepted friend's genres", async () => {
        const user = await createSignedInUser();
        const friend = await friendWhoReadPolar();
        await createTestFriendship(user.id, friend.id);

        const res = await user.agent
            .get(`/friends/${friend.id}/reading-genres?year=${YEAR}`)
            .expect(200);

        expect(testGenres(res.body)).toEqual([
            { code: expect.any(String), label: "Polar", count: 1 },
        ]);
    });

    it("refuses someone who isn't an accepted friend", async () => {
        const user = await createSignedInUser();
        const pending = await friendWhoReadPolar();
        const stranger = await friendWhoReadPolar();
        await createTestFriendship(pending.id, user.id, "pending");

        for (const other of [pending, stranger]) {
            await user.agent
                .get(`/friends/${other.id}/reading-genres?year=${YEAR}`)
                .expect(404);
        }
    });
});
