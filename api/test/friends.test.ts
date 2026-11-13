import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { evaluateFriendshipBadge } from "../src/services/friends.js";
import {
    createSignedInUser,
    createTestBadge,
    createTestFriendship,
    createTestUser,
} from "./fixtures.js";

// Unique per test run, short enough for the 40-character limit.
const name = (prefix: string) => `${prefix}-${randomUUID().slice(0, 8)}`;

describe("signed-out requests", () => {
    const id = randomUUID();
    it.each([
        ["get", "/friendships"],
        ["post", "/friendships"],
        ["post", `/friendships/${id}/accept`],
        ["delete", `/friendships/${id}`],
        ["post", `/friendships/${id}/evaluate-badges`],
        ["get", "/profiles/search?q=ab"],
        ["get", `/friends/${id}/profile`],
        ["get", `/friends/${id}/badges`],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("POST /friendships", () => {
    it("creates a pending request from the caller", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser({ username: name("autre") });

        const res = await user.agent.post("/friendships").send({ addressee_id: other.id }).expect(201);

        expect(await prisma.friendship.findUniqueOrThrow({ where: { id: res.body.id } })).toMatchObject({
            requester_id: user.id,
            addressee_id: other.id,
            status: "pending",
        });
    });

    // Security flaw 1: Supabase let the requester insert an accepted friendship.
    it.each([{ status: "accepted" }, { requester_id: randomUUID() }])(
        "refuses a client-supplied %o",
        async (extra) => {
            const user = await createSignedInUser();
            const other = await createTestUser({ username: name("autre") });

            await user.agent
                .post("/friendships")
                .send({ addressee_id: other.id, ...extra })
                .expect(400);

            expect(await prisma.friendship.count({ where: { addressee_id: other.id } })).toBe(0);
        },
    );

    it("refuses a request to oneself", async () => {
        const user = await createSignedInUser({ username: name("moi") });
        await user.agent.post("/friendships").send({ addressee_id: user.id }).expect(400);
    });

    it("refuses an unknown user, or one without a username", async () => {
        const user = await createSignedInUser();
        const anonymous = await createTestUser();
        await user.agent.post("/friendships").send({ addressee_id: randomUUID() }).expect(404);
        await user.agent.post("/friendships").send({ addressee_id: anonymous.id }).expect(404);
    });

    it("answers 409 when a link already exists, in either direction", async () => {
        const user = await createSignedInUser({ username: name("moi") });
        const other = await createTestUser({ username: name("autre") });
        await createTestFriendship(other.id, user.id, "pending");

        await user.agent.post("/friendships").send({ addressee_id: other.id }).expect(409);
    });
});

describe("POST /friendships/:id/accept", () => {
    it("lets the addressee accept a pending request", async () => {
        const requester = await createTestUser({ username: name("demande") });
        const addressee = await createSignedInUser();
        const id = await createTestFriendship(requester.id, addressee.id, "pending");

        await addressee.agent.post(`/friendships/${id}/accept`).expect(204);

        expect(await prisma.friendship.findUniqueOrThrow({ where: { id } })).toMatchObject({
            status: "accepted",
            requester_id: requester.id,
            addressee_id: addressee.id,
        });
    });

    it("refuses the requester accepting their own request", async () => {
        const requester = await createSignedInUser();
        const addressee = await createTestUser({ username: name("cible") });
        const id = await createTestFriendship(requester.id, addressee.id, "pending");

        await requester.agent.post(`/friendships/${id}/accept`).expect(404);

        expect((await prisma.friendship.findUniqueOrThrow({ where: { id } })).status).toBe("pending");
    });

    it("refuses an outsider", async () => {
        const outsider = await createSignedInUser();
        const a = await createTestUser();
        const b = await createTestUser();
        const id = await createTestFriendship(a.id, b.id, "pending");

        await outsider.agent.post(`/friendships/${id}/accept`).expect(404);
    });
});

describe("DELETE /friendships/:id", () => {
    it.each(["requester", "addressee"] as const)("lets the %s remove it", async (side) => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        const id =
            side === "requester"
                ? await createTestFriendship(user.id, other.id)
                : await createTestFriendship(other.id, user.id);

        await user.agent.delete(`/friendships/${id}`).expect(204);

        expect(await prisma.friendship.count({ where: { id } })).toBe(0);
    });

    it("refuses an outsider", async () => {
        const outsider = await createSignedInUser();
        const a = await createTestUser();
        const b = await createTestUser();
        const id = await createTestFriendship(a.id, b.id);

        await outsider.agent.delete(`/friendships/${id}`).expect(404);

        expect(await prisma.friendship.count({ where: { id } })).toBe(1);
    });
});

describe("GET /friendships", () => {
    it("lists the caller's links, from their side, hiding profiles without a username", async () => {
        const user = await createSignedInUser();
        const sentTo = await createTestUser({ username: name("envoi") });
        const receivedFrom = await createTestUser({ username: name("recu") });
        const anonymous = await createTestUser();
        const strangerA = await createTestUser({ username: name("x") });
        const strangerB = await createTestUser({ username: name("y") });
        const sent = await createTestFriendship(user.id, sentTo.id, "pending");
        const received = await createTestFriendship(receivedFrom.id, user.id, "accepted");
        await createTestFriendship(user.id, anonymous.id);
        await createTestFriendship(strangerA.id, strangerB.id);

        const res = await user.agent.get("/friendships").expect(200);

        expect(res.body).toHaveLength(2);
        expect(res.body).toContainEqual(
            expect.objectContaining({
                id: sent,
                status: "pending",
                direction: "outgoing",
                profile: { id: sentTo.id, username: expect.any(String) },
            }),
        );
        expect(res.body).toContainEqual(
            expect.objectContaining({ id: received, status: "accepted", direction: "incoming" }),
        );
    });
});

describe("GET /profiles/search", () => {
    it("finds other users case-insensitively, never the caller", async () => {
        const marker = randomUUID().slice(0, 8);
        const user = await createSignedInUser({ username: `Moi-${marker}` });
        const other = await createTestUser({ username: `Autre-${marker}` });

        const res = await user.agent.get(`/profiles/search?q=${marker.toUpperCase()}`).expect(200);

        expect(res.body).toEqual([{ id: other.id, username: `Autre-${marker}` }]);
    });

    it("treats % and _ literally", async () => {
        const user = await createSignedInUser();
        await createTestUser({ username: name("joker") });

        const percent = await user.agent.get("/profiles/search?q=%25%25").expect(200);
        const underscore = await user.agent.get("/profiles/search?q=__").expect(200);

        expect(percent.body).toEqual([]);
        expect(underscore.body).toEqual([]);
    });

    it("requires at least 2 characters", async () => {
        const user = await createSignedInUser();
        await user.agent.get("/profiles/search?q=a").expect(400);
    });
});

describe("friend views", () => {
    it("shows the profile to a friend or a pending request, not to a stranger", async () => {
        const user = await createSignedInUser();
        const friend = await createTestUser({ username: name("amie") });
        const pending = await createTestUser({ username: name("attente") });
        const stranger = await createTestUser({ username: name("inconnu") });
        await createTestFriendship(user.id, friend.id);
        await createTestFriendship(pending.id, user.id, "pending");

        const res = await user.agent.get(`/friends/${friend.id}/profile`).expect(200);
        expect(res.body).toEqual({
            id: friend.id,
            username: expect.any(String),
            favorite_book_title: null,
            favorite_book_author: null,
        });
        await user.agent.get(`/friends/${pending.id}/profile`).expect(200);
        await user.agent.get(`/friends/${stranger.id}/profile`).expect(404);
    });

    it("shows badges to an accepted friend only", async () => {
        const user = await createSignedInUser();
        const friend = await createTestUser();
        const pending = await createTestUser();
        await createTestFriendship(friend.id, user.id);
        await createTestFriendship(user.id, pending.id, "pending");
        const badge = await createTestBadge({ metric: "friends_count", threshold: 1 });
        await prisma.userBadge.create({ data: { user_id: friend.id, badge_id: badge.id } });

        const res = await user.agent.get(`/friends/${friend.id}/badges`).expect(200);
        expect(res.body).toMatchObject([{ badge: { id: badge.id } }]);
        await user.agent.get(`/friends/${pending.id}/badges`).expect(404);
        await user.agent.get(`/friends/${randomUUID()}/badges`).expect(404);
    });
});

describe("friendship badge", () => {
    it("refuses a pending friendship", async () => {
        const a = await createTestUser();
        const b = await createTestUser();
        const id = await createTestFriendship(a.id, b.id, "pending");
        await expect(evaluateFriendshipBadge(prisma, id, a.id)).rejects.toMatchObject({ status: 404 });
    });

    it("refuses an outsider", async () => {
        const outsider = await createTestUser();
        const a = await createTestUser();
        const b = await createTestUser();
        const id = await createTestFriendship(a.id, b.id);
        await expect(evaluateFriendshipBadge(prisma, id, outsider.id)).rejects.toMatchObject({
            status: 404,
        });
    });

    it("awards both sides, returns only the caller's new badges", async () => {
        const badge = await createTestBadge({ metric: "friends_count", threshold: 1 });
        const requester = await createTestUser();
        const addressee = await createSignedInUser();
        const id = await createTestFriendship(requester.id, addressee.id);

        const res = await addressee.agent.post(`/friendships/${id}/evaluate-badges`).expect(200);

        expect(res.body).toEqual([expect.objectContaining({ id: badge.id })]);
        expect(await prisma.userBadge.count({ where: { badge_id: badge.id } })).toBe(2);
        expect(await evaluateFriendshipBadge(prisma, id, requester.id)).toEqual([]);
    });

    it("counts friends in both directions", async () => {
        const badge = await createTestBadge({ metric: "friends_count", threshold: 2 });
        const user = await createTestUser();
        const a = await createTestUser();
        const b = await createTestUser();
        await createTestFriendship(user.id, a.id);
        const id = await createTestFriendship(b.id, user.id);

        const badges = await evaluateFriendshipBadge(prisma, id, user.id);

        expect(badges.map((earned) => earned.id)).toEqual([badge.id]);
    });
});
