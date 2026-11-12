import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma.js";
import { createProfileForNewUser } from "../src/services/createProfileForNewUser.js";

const DAY = 24 * 60 * 60 * 1000;
const cleanups: (() => Promise<unknown>)[] = [];
afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

// A bare user row: bypasses Better Auth so its hook doesn't run first.
async function bareUser(): Promise<string> {
    const id = randomUUID();
    await prisma.user.create({ data: { id, email: `test-${id}@example.com`, name: "" } });
    cleanups.push(() => prisma.user.delete({ where: { id } }));
    return id;
}

async function constantTemplate(validFrom: Date, validUntil: Date): Promise<string> {
    const template = await prisma.bingoTemplate.create({
        data: {
            title: `[Test] ${randomUUID()}`,
            kind: "constant",
            grid_size: 12,
            valid_from: validFrom,
            valid_until: validUntil,
        },
    });
    // Runs after the user cleanup (reverse order), once no grid references it.
    cleanups.unshift(() => prisma.bingoTemplate.delete({ where: { id: template.id } }));
    return template.id;
}

describe("createProfileForNewUser", () => {
    it("creates the profile and a main 12-cell grid on the current edition", async () => {
        const now = Date.now();
        await constantTemplate(new Date(now - 400 * DAY), new Date(now - 40 * DAY));
        const current = await constantTemplate(new Date(now - 30 * DAY), new Date(now + 300 * DAY));
        const userId = await bareUser();

        await createProfileForNewUser(prisma, userId);

        const profile = await prisma.profile.findUniqueOrThrow({
            where: { id: userId },
            include: { main_user_bingo: true },
        });
        expect(profile.main_grid_size).toBe(12);
        expect(profile.main_user_bingo).toMatchObject({
            template_id: current,
            grid_size: 12,
            is_main: true,
        });
    });

    it("is idempotent", async () => {
        const now = Date.now();
        await constantTemplate(new Date(now - DAY), new Date(now + DAY));
        const userId = await bareUser();

        await createProfileForNewUser(prisma, userId);
        await createProfileForNewUser(prisma, userId);

        expect(await prisma.userBingo.count({ where: { user_id: userId } })).toBe(1);
    });
});
