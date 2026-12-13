import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { computeStreak, parseDay } from "../src/services/readingStreak.js";
import {
    createSignedInUser,
    createTestCell,
    createTestFriendship,
    createTestGrid,
    createTestUser,
    createTestWork,
} from "./fixtures.js";

const BOOK = { book_title: "Titre", book_author: "Autrice" };

function createUserBook(
    userId: string,
    data: { status?: "read" | "idea" | "reading"; linked_cell_id?: string; book_id?: string } = {},
) {
    return prisma.userBook.create({
        data: { ...BOOK, status: "idea", ...data, user_id: userId },
    });
}

const statusOf = async (id: string) =>
    (await prisma.userBook.findUniqueOrThrow({ where: { id } })).status;

// The local date as the app sends it; UTC is within a day of every time zone.
const today = () => new Date().toISOString().slice(0, 10);
const shift = (day: string, days: number) =>
    new Date(parseDay(day).getTime() + days * 86_400_000).toISOString().slice(0, 10);

describe("signed-out requests", () => {
    const id = randomUUID();
    it.each([
        ["post", `/user-books/${id}/start`],
        ["post", `/user-books/${id}/set-aside`],
        ["post", `/user-books/${id}/finish`],
        ["get", `/reading-streak?today=${today()}`],
        ["put", `/reading-days/${today()}`],
        ["delete", `/reading-days/${today()}`],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("the book in progress", () => {
    it("is created from the home page, replacing the previous one", async () => {
        const user = await createSignedInUser();
        const previous = await createUserBook(user.id, { status: "reading" });

        const res = await user.agent
            .post("/user-books")
            .send({ ...BOOK, status: "reading" })
            .expect(201);

        expect(res.body).toMatchObject({ status: "reading", book_rating: null, read_at: null });
        expect(await statusOf(previous.id)).toBe("idea");
    });

    it("refuses a rating or read date", async () => {
        const user = await createSignedInUser();
        await user.agent.post("/user-books").send({ ...BOOK, status: "reading", book_rating: 4 }).expect(400);
        expect(await prisma.userBook.count({ where: { user_id: user.id } })).toBe(0);
    });

    it("starts from an idea, which stays suggested on its cell", async () => {
        const user = await createSignedInUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, { suggested_book_title: "Titre" });
        const idea = await createUserBook(user.id, { linked_cell_id: cellId });
        const previous = await createUserBook(user.id, { status: "reading" });

        const res = await user.agent.post(`/user-books/${idea.id}/start`).expect(200);

        expect(res.body).toMatchObject({ status: "reading", linked_cell_id: cellId });
        expect(await statusOf(previous.id)).toBe("idea");
    });

    it("only starts the caller's ideas", async () => {
        const user = await createSignedInUser();
        const others = await createUserBook((await createTestUser()).id);
        const read = await createUserBook(user.id, { status: "read" });

        await user.agent.post(`/user-books/${others.id}/start`).expect(404);
        await user.agent.post(`/user-books/${read.id}/start`).expect(409);
        expect(await statusOf(others.id)).toBe("idea");
        expect(await statusOf(read.id)).toBe("read");
    });

    it("is set aside back to the ideas", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading" });
        const idea = await createUserBook(user.id);

        await user.agent.post(`/user-books/${reading.id}/set-aside`).expect(200);
        await user.agent.post(`/user-books/${idea.id}/set-aside`).expect(409);
        expect(await statusOf(reading.id)).toBe("idea");
    });

    it("is finished as a read book, sharing its review with the work", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork(2);
        const reading = await createUserBook(user.id, { status: "reading", book_id: bookIds[0]! });
        const earlier = await createUserBook(user.id, { status: "read", book_id: bookIds[1]! });

        const res = await user.agent
            .post(`/user-books/${reading.id}/finish`)
            .send({ book_rating: 4.5, book_note: "Super", read_at: "2026-12-01T10:00:00.000Z" })
            .expect(200);

        expect(res.body).toMatchObject({
            status: "read",
            book_rating: 4.5,
            book_note: "Super",
            read_at: "2026-12-01T10:00:00.000Z",
        });
        const shared = await prisma.userBook.findUniqueOrThrow({ where: { id: earlier.id } });
        expect(Number(shared.book_rating)).toBe(4.5);
        expect(shared.book_note).toBe("Super");
    });

    it("only finishes the caller's book in progress", async () => {
        const user = await createSignedInUser();
        const others = await createUserBook((await createTestUser()).id, { status: "reading" });
        const idea = await createUserBook(user.id);
        const body = { read_at: "2026-12-01T10:00:00.000Z" };

        await user.agent.post(`/user-books/${others.id}/finish`).send(body).expect(404);
        await user.agent.post(`/user-books/${idea.id}/finish`).send(body).expect(409);
        await user.agent.post(`/user-books/${idea.id}/finish`).send({}).expect(400);
        expect(await statusOf(others.id)).toBe("reading");
        expect(await statusOf(idea.id)).toBe("idea");
    });

    it("is shown to friends, without its private note", async () => {
        const user = await createSignedInUser();
        const friend = await createTestUser();
        await createTestFriendship(user.id, friend.id);
        const reading = await prisma.userBook.create({
            data: { ...BOOK, status: "reading", book_note: "Privé", user_id: friend.id },
        });

        const res = await user.agent.get(`/friends/${friend.id}/user-books`).expect(200);

        expect(res.body).toEqual([expect.objectContaining({ id: reading.id, status: "reading" })]);
        expect(res.body[0]).not.toHaveProperty("book_note");
    });
});

describe("reading streak", () => {
    it("checks in today, idempotently, and undoes it", async () => {
        const user = await createSignedInUser();
        const day = today();
        await prisma.readingDay.create({ data: { user_id: user.id, day: parseDay(shift(day, -1)) } });

        await user.agent.put(`/reading-days/${day}`).expect(200);
        const res = await user.agent.put(`/reading-days/${day}`).expect(200);
        expect(res.body).toEqual({ current: 2, best: 2, read_today: true });

        const undone = await user.agent.delete(`/reading-days/${day}`).expect(200);
        expect(undone.body).toEqual({ current: 1, best: 1, read_today: false });
    });

    it("reads only the caller's days", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        await prisma.readingDay.create({ data: { user_id: other.id, day: parseDay(today()) } });

        const res = await user.agent.get(`/reading-streak?today=${today()}`).expect(200);

        expect(res.body).toEqual({ current: 0, best: 0, read_today: false });
    });

    it.each([
        ["a backfilled day", (day: string) => shift(day, -3)],
        ["a future day", (day: string) => shift(day, 3)],
        ["a malformed day", () => "hier"],
    ])("refuses %s", async (_, dayOf) => {
        const user = await createSignedInUser();
        await user.agent.put(`/reading-days/${dayOf(today())}`).expect(400);
        expect(await prisma.readingDay.count({ where: { user_id: user.id } })).toBe(0);
    });
});

describe("computeStreak", () => {
    const days = (...list: string[]) => list.map(parseDay);
    const day = parseDay("2026-12-13");

    it("counts the run ending today", () => {
        expect(computeStreak(days("2026-12-13", "2026-12-12", "2026-12-10"), day)).toEqual({
            current: 2,
            best: 2,
            read_today: true,
        });
    });

    it("keeps the run alive until today ends", () => {
        expect(computeStreak(days("2026-12-12", "2026-12-11"), day).current).toBe(2);
    });

    it("breaks after a missed day, keeping the best run", () => {
        expect(
            computeStreak(days("2026-12-11", "2026-12-05", "2026-12-04", "2026-12-03"), day),
        ).toEqual({ current: 0, best: 3, read_today: false });
    });
});
