import { describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma.js";
import { awardBadges } from "../src/services/badges.js";
import { createTestBadge, createTestUser } from "./fixtures.js";

const ids = (badges: { id: string }[]) => badges.map((badge) => badge.id).sort();

describe("awardBadges", () => {
    it("awards the thresholds reached, not the ones above", async () => {
        const user = await createTestUser();
        const first = await createTestBadge({ metric: "books_read_count", threshold: 1 });
        const second = await createTestBadge({ metric: "books_read_count", threshold: 25 });
        await createTestBadge({ metric: "books_read_count", threshold: 50 });

        expect(ids(await awardBadges(prisma, user.id, { books_read_count: 0 }))).toEqual([]);
        expect(ids(await awardBadges(prisma, user.id, { books_read_count: 30 }))).toEqual(
            ids([first, second]),
        );
    });

    it("only returns newly earned badges", async () => {
        const user = await createTestUser();
        const first = await createTestBadge({ metric: "books_read_count", threshold: 1 });
        const second = await createTestBadge({ metric: "books_read_count", threshold: 2 });

        await awardBadges(prisma, user.id, { books_read_count: 1 });
        const later = await awardBadges(prisma, user.id, { books_read_count: 2 });

        expect(ids(later)).toEqual([second.id]);
        expect(
            await prisma.userBadge.count({
                where: { user_id: user.id, badge_id: { in: [first.id, second.id] } },
            }),
        ).toBe(2);
    });

    it("only evaluates the metrics it is given", async () => {
        const user = await createTestUser();
        const favorite = await createTestBadge({ metric: "favorite_book_set" });
        const friends = await createTestBadge({ metric: "friends_count", threshold: 1 });

        expect(ids(await awardBadges(prisma, user.id, { friends_count: 1 }))).toEqual([friends.id]);
        expect(ids(await awardBadges(prisma, user.id, { favorite_book_set: 1 }))).toEqual([
            favorite.id,
        ]);
    });

    it("returns the badge as the app displays it", async () => {
        const user = await createTestUser();
        const badge = await createTestBadge({ metric: "books_read_count", threshold: 1 });

        expect(await awardBadges(prisma, user.id, { books_read_count: 1 })).toContainEqual({
            id: badge.id,
            code: badge.code,
            label: badge.code,
            description: badge.code,
            icon: null,
            criteria: { metric: "books_read_count", threshold: 1 },
        });
    });
});
