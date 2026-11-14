import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import type { PushMessage, PushSender } from "../src/lib/expoPush.js";
import { renewConstantBingos, sendInactivityReminders } from "../src/services/cron.js";
import {
    createTestBingo,
    createTestCell,
    createTestTemplate,
    createTestTheme,
    createTestUser,
} from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);
const CRON = { Authorization: `Bearer ${process.env.CRON_SECRET}` };

describe("cron routes", () => {
    it.each(["/cron/renew-constant-bingo", "/cron/send-inactivity-reminders"])(
        "%s refuses a missing or wrong secret",
        async (path) => {
            await request(app).get(path).expect(401);
            await request(app).get(path).set("Authorization", "Bearer nope").expect(401);
        },
    );

    it("runs with the cron secret", async () => {
        const res = await request(app).get("/cron/renew-constant-bingo").set(CRON).expect(200);
        expect(res.body).toEqual({ renewed: 0, failed: 0 });
    });
});

describe("renewConstantBingos", () => {
    async function userOnExpiredEdition(gridSize: number) {
        const user = await createTestUser();
        const expired = await createTestTemplate({
            gridSize,
            validFrom: daysAgo(400),
            validUntil: daysAgo(10),
        });
        const { userBingoId } = await createTestBingo(user.id, {
            templateId: expired.id,
            gridSize,
            isMain: true,
        });
        return { userId: user.id, oldBingoId: userBingoId };
    }

    it("starts everyone again on the current 12-cell edition, whatever their size", async () => {
        const grown = await userOnExpiredEdition(48);
        const starter = await userOnExpiredEdition(12);
        const current = await createTestTemplate({ gridSize: 12 });
        await createTestTemplate({ gridSize: 48 });

        expect(await renewConstantBingos(prisma)).toEqual({ renewed: 2, failed: 0 });

        for (const { userId, oldBingoId } of [grown, starter]) {
            const profile = await prisma.profile.findUniqueOrThrow({
                where: { id: userId },
                include: { main_user_bingo: true },
            });
            expect(profile.main_grid_size).toBe(12);
            expect(profile.main_user_bingo).toMatchObject({
                template_id: current.id,
                title: current.title,
                grid_size: 12,
            });
            expect(await prisma.userBingo.count({ where: { id: oldBingoId } })).toBe(1);
        }
    });

    it("waits while the new 12-cell edition isn't published", async () => {
        const { userId, oldBingoId } = await userOnExpiredEdition(24);
        await createTestTemplate({ gridSize: 24 });

        expect(await renewConstantBingos(prisma)).toEqual({ renewed: 0, failed: 0 });

        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: userId } });
        expect(profile.main_user_bingo_id).toBe(oldBingoId);
    });

    it("leaves a main grid whose edition is still current", async () => {
        const user = await createTestUser();
        const { userBingoId } = await createTestBingo(user.id, {
            gridSize: 24,
            isMain: true,
        });
        await createTestTemplate({ gridSize: 12 });

        await renewConstantBingos(prisma);

        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile.main_user_bingo_id).toBe(userBingoId);
    });

    it("renews a user once, even across two runs", async () => {
        const { userId } = await userOnExpiredEdition(12);
        await createTestTemplate({ gridSize: 12 });

        await Promise.all([renewConstantBingos(prisma), renewConstantBingos(prisma)]);
        await renewConstantBingos(prisma);

        expect(await prisma.userBingo.count({ where: { user_id: userId } })).toBe(2);
    });
});

describe("sendInactivityReminders", () => {
    function fakePush(fail: string[] = []) {
        const sent: PushMessage[] = [];
        const sender: PushSender = async (messages) => {
            sent.push(...messages);
            return messages.map((message) =>
                fail.includes(message.to)
                    ? { success: false, error: "DeviceNotRegistered" }
                    : { success: true },
            );
        };
        return { sent, sender };
    }

    // A user with notifications on, whose only grid has had no activity for `idleDays`.
    async function idleUser(
        idleDays: number,
        profile: { notifications_enabled?: boolean; expo_push_token?: string | null } = {},
    ) {
        const user = await createTestUser();
        const token = `ExponentPushToken[${user.id}]`;
        await prisma.profile.update({
            where: { id: user.id },
            data: { notifications_enabled: true, expo_push_token: token, ...profile },
        });
        const { userBingoId } = await createTestBingo(user.id, {
            gridSize: 3,
            createdAt: daysAgo(idleDays),
        });
        return { userId: user.id, token, userBingoId };
    }

    it("reminds a user idle for 30 days, and stamps the reminder", async () => {
        const { userId, token } = await idleUser(40);
        const push = fakePush();

        expect(await sendInactivityReminders(prisma, push.sender)).toEqual({ sent: 1, failed: 0 });

        expect(push.sent).toEqual([
            { to: token, title: expect.stringContaining("vu·e"), body: expect.any(String) },
        ]);
        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: userId } });
        expect(profile.last_reminder_sent_at).toBeInstanceOf(Date);
    });

    it("measures activity from the latest completed cell", async () => {
        const { userBingoId } = await idleUser(60);
        const theme = await createTestTheme();
        await createTestCell(userBingoId, theme, 0, {
            completed: true,
            book_title: "Récent",
            updated_at: daysAgo(5),
        });
        const push = fakePush();

        await sendInactivityReminders(prisma, push.sender);

        expect(push.sent).toEqual([]);
    });

    it("ignores a finished grid: nothing is waiting there", async () => {
        const { userBingoId } = await idleUser(60);
        const theme = await createTestTheme();
        for (const position of [0, 1, 2]) {
            await createTestCell(userBingoId, theme, position, {
                completed: true,
                book_title: `Livre ${position}`,
                updated_at: daysAgo(50),
            });
        }
        const push = fakePush();

        await sendInactivityReminders(prisma, push.sender);

        expect(push.sent).toEqual([]);
    });

    it.each([
        ["recently active", 5, {}],
        ["notifications off", 40, { notifications_enabled: false }],
        ["without a push token", 40, { expo_push_token: null }],
    ] as const)("leaves a user %s alone", async (_label, idleDays, profile) => {
        await idleUser(idleDays, profile);
        const push = fakePush();

        expect(await sendInactivityReminders(prisma, push.sender)).toEqual({ sent: 0, failed: 0 });
    });

    it("doesn't remind again within 30 days", async () => {
        const { userId } = await idleUser(40);
        await prisma.profile.update({
            where: { id: userId },
            data: { last_reminder_sent_at: daysAgo(10) },
        });
        const push = fakePush();

        await sendInactivityReminders(prisma, push.sender);

        expect(push.sent).toEqual([]);
    });

    it("reminds a user once even when the run happens twice at once", async () => {
        await idleUser(40);
        const push = fakePush();

        await Promise.all([
            sendInactivityReminders(prisma, push.sender),
            sendInactivityReminders(prisma, push.sender),
        ]);

        expect(push.sent).toHaveLength(1);
    });

    it("counts failed pushes, still stamping them so they're retried next month", async () => {
        const ok = await idleUser(40);
        const broken = await idleUser(40);
        const push = fakePush([broken.token]);

        expect(await sendInactivityReminders(prisma, push.sender)).toEqual({ sent: 1, failed: 1 });

        const stamped = await prisma.profile.count({
            where: { id: { in: [ok.userId, broken.userId] }, last_reminder_sent_at: { not: null } },
        });
        expect(stamped).toBe(2);
        expect(await sendInactivityReminders(prisma, fakePush().sender)).toEqual({ sent: 0, failed: 0 });
    });
});
