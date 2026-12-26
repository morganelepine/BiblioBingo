import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { createSignedInUser, createTestUser, createTestWork } from "./fixtures.js";

const today = () => new Date().toISOString().slice(0, 10);
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

// 30 minutes read over the last 40 (10 paused), from page 10.
const SESSION = {
    started_at: minutesAgo(40),
    ended_at: minutesAgo(0),
    duration_seconds: 1800,
    start_page: 10,
};

function createReading(userId: string, data: { book_id?: string; current_page?: number } = {}) {
    return prisma.userBook.create({
        data: { book_title: "Titre", status: "reading", current_page: 10, ...data, user_id: userId },
    });
}

const sessionsOf = (userId: string) =>
    prisma.readingSession.findMany({ where: { user_id: userId } });

describe("a timed reading", () => {
    it("is saved with the page reached", async () => {
        const user = await createSignedInUser();
        const reading = await createReading(user.id);

        await user.agent
            .put(`/user-books/${reading.id}/progress`)
            .send({ current_page: 40, today: today(), session: SESSION })
            .expect(200);

        const [session] = await sessionsOf(user.id);
        expect(session).toMatchObject({ book_title: "Titre", duration_seconds: 1800, pages: 30 });
    });

    it.each([
        ["without a page", { session: SESSION }],
        ["ending in the future", { current_page: 40, session: { ...SESSION, ended_at: new Date(Date.now() + 3_600_000).toISOString() } }],
        ["longer than its time span", { current_page: 40, session: { ...SESSION, duration_seconds: 3600 } }],
        ["starting past the page reached", { current_page: 5, session: SESSION }],
        ["with an unknown field", { current_page: 40, session: { ...SESSION, pages: 30 } }],
    ])("is refused %s", async (_, body) => {
        const user = await createSignedInUser();
        const reading = await createReading(user.id);

        await user.agent
            .put(`/user-books/${reading.id}/progress`)
            .send({ today: today(), ...body })
            .expect(400);

        expect(await sessionsOf(user.id)).toHaveLength(0);
    });

    it("is refused on someone else's book", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        const reading = await createReading(other.id);

        await user.agent
            .put(`/user-books/${reading.id}/progress`)
            .send({ current_page: 40, today: today(), session: SESSION })
            .expect(404);

        expect(await sessionsOf(other.id)).toHaveLength(0);
        expect(await sessionsOf(user.id)).toHaveLength(0);
    });
});

describe("the reading time stats", () => {
    const year = new Date().getUTCFullYear();

    it("are refused signed out", async () => {
        await request(app).get(`/reading-sessions/stats?year=${year}`).expect(401);
    });

    it("add up the caller's sessions of the year only", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        const session = (userId: string, started_at: Date, duration_seconds: number, pages: number) => ({
            user_id: userId,
            book_title: "Titre",
            started_at,
            ended_at: new Date(started_at.getTime() + duration_seconds * 1000),
            duration_seconds,
            pages,
        });
        const march = new Date(Date.UTC(year, 2, 10, 20));
        await prisma.readingSession.createMany({
            data: [
                session(user.id, march, 3600, 40),
                session(user.id, march, 1800, 20),
                // An audiobook: counted in the time, not in the speed.
                session(user.id, march, 1800, 0),
                session(user.id, new Date(Date.UTC(year - 1, 11, 31, 20)), 3600, 100),
                session(other.id, march, 3600, 100),
            ],
        });

        const res = await user.agent.get(`/reading-sessions/stats?year=${year}`).expect(200);

        expect(res.body).toMatchObject({
            total_seconds: 7200,
            session_count: 3,
            pages: 60,
            pages_per_hour: 40,
            average_session_seconds: 2400,
        });
        expect(res.body.seconds_by_month[2]).toBe(7200);
        expect(res.body.seconds_by_month[0]).toBe(0);
    });

    it("are empty without any session", async () => {
        const user = await createSignedInUser();
        const res = await user.agent.get(`/reading-sessions/stats?year=${year}`).expect(200);
        expect(res.body).toMatchObject({ total_seconds: 0, pages_per_hour: null, average_session_seconds: null });
    });
});

describe("the reading time on a book's page", () => {
    it("adds up the caller's sessions of every edition of the work", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        const { bookIds } = await createTestWork(2);
        const session = (userId: string, book_id: string) => ({
            user_id: userId,
            book_id,
            book_title: "Titre",
            started_at: new Date(Date.now() - 7_200_000),
            ended_at: new Date(Date.now() - 3_600_000),
            duration_seconds: 3600,
            pages: 30,
        });
        await prisma.readingSession.createMany({
            data: [session(user.id, bookIds[0]!), session(user.id, bookIds[1]!), session(other.id, bookIds[0]!)],
        });

        const res = await user.agent.get(`/catalogue/books/${bookIds[0]}`).expect(200);

        expect(res.body.my_reading_time).toEqual({ seconds: 7200, sessions: 2 });
    });

    it("is null when never timed", async () => {
        const user = await createSignedInUser();
        const { bookIds } = await createTestWork();
        const res = await user.agent.get(`/catalogue/books/${bookIds[0]}`).expect(200);
        expect(res.body.my_reading_time).toBeNull();
    });
});
