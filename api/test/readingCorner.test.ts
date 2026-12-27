import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { parseDay } from "../src/lib/day.js";
import { computeStreak } from "../src/services/readingStreak.js";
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
    data: {
        status?: "read" | "idea" | "reading";
        linked_cell_id?: string;
        book_id?: string;
        book_title?: string;
        started_at?: Date;
    } = {},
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
        ["put", `/user-books/${id}/progress`],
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

    it("logs the last pages when finished today, and only then", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading", started_at: new Date() });
        const next = await createUserBook(user.id);
        await user.agent
            .put(`/user-books/${reading.id}/progress`)
            .send({ current_page: 180, page_total: 250, today: today() })
            .expect(200);

        await user.agent
            .post(`/user-books/${reading.id}/finish`)
            .send({ read_at: new Date().toISOString(), today: today() })
            .expect(200);

        const pagesToday = async () =>
            (
                await prisma.readingDay.findFirstOrThrow({ where: { user_id: user.id, day: parseDay(today()) } })
            ).pages;
        expect(await pagesToday()).toBe(250);

        // Finished another day: today's log is left alone.
        await user.agent.post(`/user-books/${next.id}/start`).expect(200);
        await user.agent
            .post(`/user-books/${next.id}/finish`)
            .send({ read_at: "2026-12-01T10:00:00.000Z" })
            .expect(200);
        expect(await pagesToday()).toBe(250);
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

describe("reading progress", () => {
    const progressOf = (id: string) =>
        prisma.userBook.findUniqueOrThrow({
            where: { id },
            select: { current_page: true, page_total: true },
        });

    it("takes the edition's page count when no total is given", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork(1);
        await prisma.book.update({ where: { id: bookIds[0]! }, data: { page_count: 320 } });
        const reading = await createUserBook(user.id, { status: "reading", book_id: bookIds[0]! });

        const listed = await user.agent.get("/user-books").expect(200);
        expect(listed.body[0]).toMatchObject({ page_total: null, book: { page_count: 320 } });

        const res = await user.agent
            .put(`/user-books/${reading.id}/progress`)
            .send({ current_page: 120, today: today() })
            .expect(200);

        expect(res.body).toMatchObject({ current_page: 120, page_total: 320 });
    });

    it("keeps the reader's own total over the edition's", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading" });

        await user.agent.put(`/user-books/${reading.id}/progress`).send({ current_page: 10, page_total: 250, today: today() }).expect(200);
        await user.agent.put(`/user-books/${reading.id}/progress`).send({ current_page: 40, today: today() }).expect(200);

        expect(await progressOf(reading.id)).toEqual({ current_page: 40, page_total: 250 });
    });

    it("works without any total", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading" });

        await user.agent.put(`/user-books/${reading.id}/progress`).send({ current_page: 15, today: today() }).expect(200);

        expect(await progressOf(reading.id)).toEqual({ current_page: 15, page_total: null });
    });

    it("refuses a page past the total, or out of range", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading" });
        const url = `/user-books/${reading.id}/progress`;

        await user.agent.put(url).send({ current_page: 300, page_total: 200, today: today() }).expect(400);
        await user.agent.put(url).send({ current_page: -1, today: today() }).expect(400);
        await user.agent.put(url).send({ current_page: 1, page_total: 0, today: today() }).expect(400);
        await user.agent.put(url).send({ current_page: 1, extra: true, today: today() }).expect(400);
        expect(await progressOf(reading.id)).toEqual({ current_page: null, page_total: null });
    });

    it("only tracks the caller's book in progress", async () => {
        const user = await createSignedInUser();
        const others = await createUserBook((await createTestUser()).id, { status: "reading" });
        const idea = await createUserBook(user.id);

        await user.agent.put(`/user-books/${others.id}/progress`).send({ current_page: 5, today: today() }).expect(404);
        await user.agent.put(`/user-books/${idea.id}/progress`).send({ current_page: 5, today: today() }).expect(409);
        expect(await progressOf(others.id)).toEqual({ current_page: null, page_total: null });
    });

    it("dates a book from when it is started, keeping it when resumed", async () => {
        const user = await createSignedInUser();
        const created = await user.agent.post("/user-books").send({ ...BOOK, status: "reading" }).expect(201);
        expect(created.body.started_at).toEqual(expect.any(String));

        const resumed = await createUserBook(user.id, { started_at: new Date("2026-11-02T08:00:00.000Z") });
        const res = await user.agent.post(`/user-books/${resumed.id}/start`).expect(200);
        expect(res.body.started_at).toBe("2026-11-02T08:00:00.000Z");
    });

    it("changes the start date, never into the future", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading" });
        const url = `/user-books/${reading.id}/progress`;
        const tomorrow = new Date(Date.now() + 86_400_000).toISOString();

        await user.agent.put(url).send({ started_at: "2026-12-01T09:00:00.000Z" }).expect(200);
        await user.agent.put(url).send({ started_at: tomorrow }).expect(400);
        await user.agent.put(url).send({}).expect(400);

        const saved = await prisma.userBook.findUniqueOrThrow({ where: { id: reading.id } });
        expect(saved.started_at?.toISOString()).toBe("2026-12-01T09:00:00.000Z");
        expect(saved.current_page).toBeNull();
    });

    it("shows on the book page", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork(1);
        await prisma.book.update({ where: { id: bookIds[0]! }, data: { page_count: 200 } });
        const reading = await createUserBook(user.id, { status: "reading", book_id: bookIds[0]! });
        await user.agent.put(`/user-books/${reading.id}/progress`).send({ current_page: 50, today: today() }).expect(200);

        const res = await user.agent.get(`/catalogue/books/${bookIds[0]}`).expect(200);

        expect(res.body.my_user_books).toEqual([
            expect.objectContaining({ id: reading.id, current_page: 50, page_total: 200, book: { page_count: 200 } }),
        ]);
    });

    it("logs the pages read today, and needs the reader's day", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading", started_at: new Date() });
        const url = `/user-books/${reading.id}/progress`;

        await user.agent.put(url).send({ current_page: 30 }).expect(400);
        await user.agent.put(url).send({ current_page: 30, today: today() }).expect(200);
        await user.agent.put(url).send({ current_page: 50, today: today() }).expect(200);
        // Going back a page doesn't take pages off the day.
        await user.agent.put(url).send({ current_page: 45, today: today() }).expect(200);

        const day = await prisma.readingDay.findFirstOrThrow({ where: { user_id: user.id, day: parseDay(today()) } });
        expect(day).toMatchObject({ pages: 50, book_title: "Titre" });
    });

    it("only sets the starting point when a book started days ago gets its first page", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, {
            status: "reading",
            started_at: new Date(Date.now() - 10 * 86_400_000),
        });

        await user.agent.put(`/user-books/${reading.id}/progress`).send({ current_page: 200, today: today() }).expect(200);

        const day = await prisma.readingDay.findFirstOrThrow({ where: { user_id: user.id, day: parseDay(today()) } });
        expect(day.pages).toBe(0);
    });

    it("carries its start date to the cell it is placed on", async () => {
        const user = await createSignedInUser();
        const { bingoId } = await createTestGrid(user.id);
        const startedAt = new Date("2026-11-20T08:00:00.000Z");
        const read = await createUserBook(user.id, { status: "read", started_at: startedAt });

        await user.agent.post(`/user-books/${read.id}/apply`).send({ user_bingo_id: bingoId, position: 0 }).expect(200);

        const cell = await prisma.userBingoCell.findFirstOrThrow({ where: { user_bingo_id: bingoId, position: 0 } });
        expect(cell.started_at?.toISOString()).toBe(startedAt.toISOString());
    });

    it("is cleared once the book is finished", async () => {
        const user = await createSignedInUser();
        const reading = await createUserBook(user.id, { status: "reading" });
        await user.agent.put(`/user-books/${reading.id}/progress`).send({ current_page: 50, page_total: 100, today: today() }).expect(200);

        await user.agent
            .post(`/user-books/${reading.id}/finish`)
            .send({ read_at: "2026-12-01T10:00:00.000Z" })
            .expect(200);

        expect(await progressOf(reading.id)).toEqual({ current_page: null, page_total: 100 });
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

describe("reading month", () => {
    it("lists the caller's pages per day of the month", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        await prisma.readingDay.createMany({
            data: [
                { user_id: user.id, day: parseDay("2026-11-30"), pages: 99 },
                { user_id: user.id, day: parseDay("2026-12-02"), pages: 20 },
                { user_id: user.id, day: parseDay("2026-12-05"), pages: 0 },
                { user_id: user.id, day: parseDay("2026-12-31"), pages: 15 },
                { user_id: other.id, day: parseDay("2026-12-03"), pages: 40 },
            ],
        });

        const res = await user.agent.get("/reading-days?month=2026-12").expect(200);

        const bare = { book_title: null, cover_url: null, books: [], added_later: false };
        expect(res.body).toEqual({
            days: [
                { day: "2026-12-02", pages: 20, ...bare },
                { day: "2026-12-05", pages: 0, ...bare },
                { day: "2026-12-31", pages: 15, ...bare },
            ],
            pages: 35,
        });
    });

    it("splits a day between the books read that day", async () => {
        const user = await createSignedInUser();
        const first = await createUserBook(user.id, {
            status: "reading",
            book_title: "Premier",
            started_at: new Date(),
        });
        await user.agent.put(`/reading-days/${today()}`).expect(200);
        await user.agent
            .put(`/user-books/${first.id}/progress`)
            .send({ current_page: 170, page_total: 250, today: today() })
            .expect(200);
        await user.agent
            .post(`/user-books/${first.id}/finish`)
            .send({ read_at: new Date().toISOString(), today: today() })
            .expect(200);
        const second = await createUserBook(user.id, { book_title: "Second" });
        await user.agent.post(`/user-books/${second.id}/start`).expect(200);
        await user.agent
            .put(`/user-books/${second.id}/progress`)
            .send({ current_page: 20, today: today() })
            .expect(200);

        const res = await user.agent.get(`/reading-days?month=${today().slice(0, 7)}`).expect(200);

        expect(res.body.days).toEqual([
            {
                day: today(),
                pages: 270,
                book_title: "Second",
                cover_url: null,
                books: [
                    { book_title: "Premier", pages: 250 },
                    { book_title: "Second", pages: 20 },
                ],
                added_later: false,
            },
        ]);
        const streak = await user.agent.get(`/reading-streak?today=${today()}`).expect(200);
        expect(streak.body).toMatchObject({ current: 1, read_today: true });
    });

    it("is added afterwards, shown in the month but not in the streak", async () => {
        const user = await createSignedInUser();
        const yesterday = shift(today(), -1);

        await user.agent
            .put(`/reading-days/${yesterday}/late`)
            .send({ pages: 30, book_title: "Oublié" })
            .expect(204);

        const month = await user.agent.get(`/reading-days?month=${yesterday.slice(0, 7)}`).expect(200);
        expect(month.body.days).toEqual([
            expect.objectContaining({ day: yesterday, pages: 30, book_title: "Oublié", added_later: true }),
        ]);
        const streak = await user.agent.get(`/reading-streak?today=${today()}`).expect(200);
        expect(streak.body).toEqual({ current: 0, best: 0, read_today: false });
    });

    it("is refused on a day already read, in the future or malformed", async () => {
        const user = await createSignedInUser();
        const yesterday = shift(today(), -1);
        await prisma.readingDay.create({ data: { user_id: user.id, day: parseDay(yesterday) } });

        await user.agent.put(`/reading-days/${yesterday}/late`).send({}).expect(409);
        await user.agent.put(`/reading-days/${shift(today(), 2)}/late`).send({}).expect(400);
        await user.agent.put(`/reading-days/hier/late`).send({}).expect(400);
        await user.agent.put(`/reading-days/${shift(today(), -5)}/late`).send({ pages: -1 }).expect(400);
        expect(await prisma.readingDay.count({ where: { user_id: user.id } })).toBe(1);
    });

    it("is removed by its owner only, leaving a day read for real", async () => {
        const user = await createSignedInUser();
        const other = await createSignedInUser();
        const late = shift(today(), -10);
        const real = shift(today(), -1);
        await prisma.readingDay.createMany({
            data: [
                { user_id: user.id, day: parseDay(late), added_later: true },
                { user_id: user.id, day: parseDay(real) },
            ],
        });

        await other.agent.delete(`/reading-days/${late}/late`).expect(204);
        expect(await prisma.readingDay.count({ where: { user_id: user.id } })).toBe(2);

        await user.agent.delete(`/reading-days/${late}/late`).expect(204);
        await user.agent.delete(`/reading-days/${real}/late`).expect(204);
        const left = await prisma.readingDay.findMany({ where: { user_id: user.id } });
        expect(left.map((row) => row.day.toISOString().slice(0, 10))).toEqual([real]);
    });

    it("refuses a malformed month, or a signed-out caller", async () => {
        const user = await createSignedInUser();
        await user.agent.get("/reading-days?month=2026-13").expect(400);
        await user.agent.get("/reading-days").expect(400);
        await request(app).get("/reading-days?month=2026-12").expect(401);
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
