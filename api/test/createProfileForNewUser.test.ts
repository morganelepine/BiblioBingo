import { describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma.js";
import { createProfileForNewUser } from "../src/services/createProfileForNewUser.js";
import { createTestTemplate, createTestUser } from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;

describe("createProfileForNewUser", () => {
    it("creates the profile and a main 12-cell grid on the current edition", async () => {
        const now = Date.now();
        await createTestTemplate({
            validFrom: new Date(now - 400 * DAY),
            validUntil: new Date(now - 40 * DAY),
        });
        const current = await createTestTemplate({
            validFrom: new Date(now - 30 * DAY),
            validUntil: new Date(now + 300 * DAY),
        });
        const user = await createTestUser({ profile: false });

        await createProfileForNewUser(prisma, user.id);

        const profile = await prisma.profile.findUniqueOrThrow({
            where: { id: user.id },
            include: { main_user_bingo: true },
        });
        expect(profile.main_grid_size).toBe(12);
        expect(profile.main_user_bingo).toMatchObject({
            template_id: current.id,
            grid_size: 12,
            is_main: true,
        });
    });

    it("is idempotent", async () => {
        await createTestTemplate();
        const user = await createTestUser({ profile: false });

        await createProfileForNewUser(prisma, user.id);
        await createProfileForNewUser(prisma, user.id);

        expect(await prisma.userBingo.count({ where: { user_id: user.id } })).toBe(1);
    });
});
