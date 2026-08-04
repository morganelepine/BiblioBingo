import { assertEquals } from "jsr:@std/assert@1";
import {
    getDueReminders,
    sendInactivityReminders,
} from "./sendInactivityReminders.ts";
import {
    createTestBingo,
    createTestCell,
    getThemeIdForCategory,
    updateTestProfile,
    withTestUser,
} from "./testSupport.ts";

function daysAgo(days: number): string {
    return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

Deno.test("returns nothing when the user's only grid is fully complete", () =>
    withTestUser(async (db, userId) => {
        await updateTestProfile(db, userId, {
            notificationsEnabled: true,
            expoPushToken: "ExponentPushToken[test]",
        });
        const themeId = await getThemeIdForCategory(db, "genre");
        const bingo = await createTestBingo(db, userId, {
            gridSize: 3,
            createdAt: daysAgo(60),
        });
        try {
            for (let position = 0; position < 3; position++) {
                await createTestCell(db, bingo.userBingoId, themeId, position, {
                    completed: true,
                    bookTitle: `Book ${position}`,
                    updatedAt: daysAgo(60),
                });
            }
            const due = await getDueReminders(db);
            assertEquals(
                due.some((r) => r.userId === userId),
                false,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);

Deno.test("returns nothing when the user was recently active", () =>
    withTestUser(async (db, userId) => {
        await updateTestProfile(db, userId, {
            notificationsEnabled: true,
            expoPushToken: "ExponentPushToken[test]",
        });
        const themeId = await getThemeIdForCategory(db, "genre");
        const bingo = await createTestBingo(db, userId, {
            gridSize: 3,
            createdAt: daysAgo(60),
        });
        try {
            await createTestCell(db, bingo.userBingoId, themeId, 0, {
                completed: true,
                bookTitle: "Dune",
                updatedAt: daysAgo(5),
            });
            const due = await getDueReminders(db);
            assertEquals(
                due.some((r) => r.userId === userId),
                false,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);

Deno.test("returns nothing when notifications are disabled", () =>
    withTestUser(async (db, userId) => {
        await updateTestProfile(db, userId, {
            notificationsEnabled: false,
            expoPushToken: "ExponentPushToken[test]",
        });
        const bingo = await createTestBingo(db, userId, {
            gridSize: 3,
            createdAt: daysAgo(60),
        });
        try {
            const due = await getDueReminders(db);
            assertEquals(
                due.some((r) => r.userId === userId),
                false,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);

Deno.test("returns nothing when there is no push token", () =>
    withTestUser(async (db, userId) => {
        await updateTestProfile(db, userId, { notificationsEnabled: true });
        const bingo = await createTestBingo(db, userId, {
            gridSize: 3,
            createdAt: daysAgo(60),
        });
        try {
            const due = await getDueReminders(db);
            assertEquals(
                due.some((r) => r.userId === userId),
                false,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);

Deno.test(
    "returns a reminder for an inactive user with an untouched grid",
    () =>
        withTestUser(async (db, userId) => {
            await updateTestProfile(db, userId, {
                notificationsEnabled: true,
                expoPushToken: "ExponentPushToken[test]",
            });
            const bingo = await createTestBingo(db, userId, {
                gridSize: 3,
                createdAt: daysAgo(60),
            });
            try {
                const due = await getDueReminders(db);
                assertEquals(
                    due.some(
                        (r) =>
                            r.userId === userId &&
                            r.expoPushToken === "ExponentPushToken[test]",
                    ),
                    true,
                );
            } finally {
                await bingo.cleanup();
            }
        }),
);

Deno.test("does not re-remind a user reminded within the last 30 days", () =>
    withTestUser(async (db, userId) => {
        await updateTestProfile(db, userId, {
            notificationsEnabled: true,
            expoPushToken: "ExponentPushToken[test]",
            lastReminderSentAt: daysAgo(5),
        });
        const bingo = await createTestBingo(db, userId, {
            gridSize: 3,
            createdAt: daysAgo(60),
        });
        try {
            const due = await getDueReminders(db);
            assertEquals(
                due.some((r) => r.userId === userId),
                false,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);

Deno.test(
    "sendInactivityReminders sends via the injected sender and stamps the throttle",
    () =>
        withTestUser(async (db, userId) => {
            await updateTestProfile(db, userId, {
                notificationsEnabled: true,
                expoPushToken: "ExponentPushToken[test]",
            });
            const bingo = await createTestBingo(db, userId, {
                gridSize: 3,
                createdAt: daysAgo(60),
            });
            try {
                const sentTo: string[] = [];
                const result = await sendInactivityReminders(db, (token) => {
                    sentTo.push(token);
                    return Promise.resolve({ success: true });
                });

                assertEquals(sentTo.includes("ExponentPushToken[test]"), true);
                assertEquals(result.sent >= 1, true);

                const { data: profile, error } = await db
                    .from("profiles")
                    .select("last_reminder_sent_at")
                    .eq("id", userId)
                    .single();
                if (error) throw error;
                assertEquals(profile.last_reminder_sent_at !== null, true);

                const dueAfter = await getDueReminders(db);
                assertEquals(
                    dueAfter.some((r) => r.userId === userId),
                    false,
                );
            } finally {
                await bingo.cleanup();
            }
        }),
);

Deno.test(
    "sendInactivityReminders still stamps the throttle when the push fails",
    () =>
        withTestUser(async (db, userId) => {
            await updateTestProfile(db, userId, {
                notificationsEnabled: true,
                expoPushToken: "ExponentPushToken[test]",
            });
            const bingo = await createTestBingo(db, userId, {
                gridSize: 3,
                createdAt: daysAgo(60),
            });
            try {
                const result = await sendInactivityReminders(db, () =>
                    Promise.resolve({
                        success: false,
                        error: "device not registered",
                    }),
                );
                assertEquals(result.failed >= 1, true);

                const { data: profile, error } = await db
                    .from("profiles")
                    .select("last_reminder_sent_at")
                    .eq("id", userId)
                    .single();
                if (error) throw error;
                assertEquals(profile.last_reminder_sent_at !== null, true);
            } finally {
                await bingo.cleanup();
            }
        }),
);
