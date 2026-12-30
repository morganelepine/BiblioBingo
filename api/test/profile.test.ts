import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { awardBadges } from "../src/services/badges.js";
import { evaluateFavoriteBookBadge, respondToReviewPrompt } from "../src/services/profile.js";
import { grantStartingCards } from "../src/services/startingCards.js";
import {
    createSignedInUser,
    createTestBadge,
    createTestUser,
    ensureCardCatalogue,
} from "./fixtures.js";
import { signUp, testEmail } from "./support.js";

async function cardCodes(userId: string): Promise<string[]> {
    const cards = await prisma.userCard.findMany({
        where: { user_id: userId },
        select: { card: { select: { code: true } } },
    });
    return cards.map((row) => row.card.code).sort();
}

describe("signed-out requests", () => {
    it.each([
        ["get", "/me"],
        ["patch", "/me"],
        ["get", "/me/badges"],
        ["post", "/me/review-prompt"],
        ["post", "/me/favorite-book/evaluate-badges"],
    ] as const)("%s %s is refused", async (method, path) => {
        await request(app)[method](path).expect(401);
    });
});

describe("GET /me", () => {
    it("returns the caller's profile, without internal bookkeeping", async () => {
        const user = await createSignedInUser();
        await prisma.profile.update({
            where: { id: user.id },
            data: { username: `pseudo-${user.id.slice(0, 8)}`, expo_push_token: "ExponentPushToken[x]" },
        });

        const res = await user.agent.get("/me").expect(200);

        expect(res.body).toMatchObject({ id: user.id, username: `pseudo-${user.id.slice(0, 8)}`, is_admin: false });
        expect(res.body).not.toHaveProperty("expo_push_token");
        expect(res.body).not.toHaveProperty("review_prompt_feedback");
        expect(res.body).not.toHaveProperty("last_reminder_sent_at");
    });
});

describe("PATCH /me", () => {
    it("updates the allowed fields and returns the profile", async () => {
        const user = await createSignedInUser();

        const res = await user.agent
            .patch("/me")
            .send({
                username: `  pseudo-${user.id.slice(0, 8)}  `,
                favorite_book_title: "Titre",
                favorite_book_author: "Autrice",
                show_book_covers: true,
                notifications_enabled: true,
                expo_push_token: "ExponentPushToken[abc]",
            })
            .expect(200);

        expect(res.body).toMatchObject({
            username: `pseudo-${user.id.slice(0, 8)}`,
            favorite_book_title: "Titre",
            favorite_book_author: "Autrice",
            show_book_covers: true,
            notifications_enabled: true,
        });
        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile.expo_push_token).toBe("ExponentPushToken[abc]");
    });

    it.each([
        { is_admin: true },
        { review_prompt_responded_at: new Date().toISOString() },
        { last_reminder_sent_at: null },
        { main_grid_size: 60 },
        { id: "00000000-0000-0000-0000-000000000000" },
    ])("refuses to change %o", async (changes) => {
        const user = await createSignedInUser();
        const before = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });

        await user.agent.patch("/me").send(changes).expect(400);

        expect(await prisma.profile.findUniqueOrThrow({ where: { id: user.id } })).toEqual(before);
    });

    it("refuses an empty username", async () => {
        const user = await createSignedInUser();
        await user.agent.patch("/me").send({ username: "   " }).expect(400);
    });

    it("refuses half a favourite book", async () => {
        const user = await createSignedInUser();
        await user.agent.patch("/me").send({ favorite_book_title: "Titre" }).expect(400);
    });

    it("answers 409 for a username already taken", async () => {
        const other = await createTestUser();
        const username = `pris-${other.id.slice(0, 8)}`;
        await prisma.profile.update({ where: { id: other.id }, data: { username } });
        const user = await createSignedInUser();

        await user.agent.patch("/me").send({ username }).expect(409, { error: "Username taken" });
    });
});

describe("GET /me/badges", () => {
    it("lists only the caller's badges, newest first", async () => {
        const user = await createSignedInUser();
        const other = await createTestUser();
        const badge = await createTestBadge({ metric: "books_read_count", threshold: 1 });
        await awardBadges(prisma, user.id, { books_read_count: 1 });
        await awardBadges(prisma, other.id, { books_read_count: 1 });

        const res = await user.agent.get("/me/badges").expect(200);

        expect(res.body).toHaveLength(1);
        expect(res.body[0]).toMatchObject({ badge: { id: badge.id, code: badge.code } });
        expect(res.body[0]).toHaveProperty("earned_at");
    });
});

describe("favourite book badge", () => {
    it("awards nothing without a favourite book", async () => {
        const user = await createTestUser();
        await createTestBadge({ metric: "favorite_book_set" });
        expect(await evaluateFavoriteBookBadge(prisma, user.id)).toEqual([]);
    });

    it("awards it once a favourite book is set, and only once", async () => {
        const user = await createSignedInUser();
        const badge = await createTestBadge({ metric: "favorite_book_set" });
        await user.agent
            .patch("/me")
            .send({ favorite_book_title: "Titre", favorite_book_author: "Autrice" })
            .expect(200);

        const first = await user.agent.post("/me/favorite-book/evaluate-badges").expect(200);
        expect(first.body).toContainEqual(expect.objectContaining({ id: badge.id }));
        const second = await user.agent.post("/me/favorite-book/evaluate-badges").expect(200);
        expect(second.body).toEqual([]);
    });
});

describe("review prompt", () => {
    it("liked: records the answer and grants a Joker", async () => {
        const cards = await ensureCardCatalogue();
        const user = await createSignedInUser();

        await user.agent.post("/me/review-prompt").send({ liked: true }).expect(204);

        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile.review_prompt_liked).toBe(true);
        expect(profile.review_prompt_feedback).toBeNull();
        expect(profile.review_prompt_responded_at).toBeInstanceOf(Date);
        const granted = await prisma.userCard.findMany({ where: { user_id: user.id } });
        expect(granted).toMatchObject([{ card_type_id: cards.joker, granted_reason: "review_prompt" }]);
    });

    it("disliked: records the trimmed feedback and grants nothing", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();

        await respondToReviewPrompt(prisma, user.id, false, "  Trop de notifications  ");

        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile).toMatchObject({
            review_prompt_liked: false,
            review_prompt_feedback: "Trop de notifications",
        });
        expect(await cardCodes(user.id)).toEqual([]);
    });

    it("stores blank feedback as null", async () => {
        const user = await createTestUser();
        await respondToReviewPrompt(prisma, user.id, false, "   ");
        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile.review_prompt_feedback).toBeNull();
    });

    it("ignores a second answer: first answer kept, no extra Joker", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();

        await respondToReviewPrompt(prisma, user.id, true, null);
        await respondToReviewPrompt(prisma, user.id, false, "changé d'avis");

        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile.review_prompt_liked).toBe(true);
        expect(await cardCodes(user.id)).toEqual(["joker"]);
    });

    it("refuses an answer without `liked`", async () => {
        const user = await createSignedInUser();
        await user.agent.post("/me/review-prompt").send({ feedback: "x" }).expect(400);
    });
});

describe("starting cards", () => {
    const STARTING = ["flashback", "grid", "joker", "late", "reco", "swap"];

    it("grants one of each starting card, available", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();

        await grantStartingCards(prisma, user.id);

        expect(await cardCodes(user.id)).toEqual(STARTING);
        const statuses = await prisma.userCard.findMany({
            where: { user_id: user.id },
            select: { status: true },
        });
        expect(statuses.every((card) => card.status === "available")).toBe(true);
    });

    it("grants nothing more on repeated or concurrent calls", async () => {
        await ensureCardCatalogue();
        const user = await createTestUser();

        await grantStartingCards(prisma, user.id);
        await Promise.all(Array.from({ length: 5 }, () => grantStartingCards(prisma, user.id)));

        expect(await cardCodes(user.id)).toEqual(STARTING);
    });

    it("are granted at sign-up", async () => {
        await ensureCardCatalogue();
        const email = testEmail();
        await signUp(email).expect(200);
        const user = await prisma.user.findUniqueOrThrow({ where: { email } });
        try {
            expect(await cardCodes(user.id)).toEqual(STARTING);
        } finally {
            await prisma.user.delete({ where: { id: user.id } });
        }
    });
});
