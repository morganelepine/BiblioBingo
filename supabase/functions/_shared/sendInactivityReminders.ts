import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

interface DueReminder {
    userId: string;
    expoPushToken: string;
}

interface UserBingoRow {
    id: string;
    user_id: string;
    grid_size: number;
    created_at: string;
}

// A user's last activity is the most recent of their incomplete grids' last-completed-cell timestamp,
// falling back to the grid's creation date if it has no completed cells yet
async function getLastActivityByUserId(
    db: SupabaseClient,
): Promise<Map<string, string>> {
    const { data: bingos, error: bingosError } = await db
        .from("user_bingos")
        .select("id, user_id, grid_size, created_at")
        .eq("is_archived", false);
    if (bingosError) throw bingosError;
    if (!bingos || bingos.length === 0) return new Map();

    const { data: completedCells, error: cellsError } = await db
        .from("user_bingo_cells")
        .select("user_bingo_id, updated_at")
        .in(
            "user_bingo_id",
            bingos.map((bingo) => bingo.id),
        )
        .eq("completed", true);
    if (cellsError) throw cellsError;

    // For each bingo, we need to know how many cells are completed and the last-completed timestamp
    const completedStatsByBingoId = new Map<
        string,
        { count: number; lastCompletedAt: string }
    >();
    for (const cell of completedCells ?? []) {
        const userBingoId = cell.user_bingo_id as string;
        const updatedAt = cell.updated_at as string;
        const existing = completedStatsByBingoId.get(userBingoId);
        completedStatsByBingoId.set(userBingoId, {
            count: (existing?.count ?? 0) + 1,
            lastCompletedAt:
                existing && existing.lastCompletedAt > updatedAt
                    ? existing.lastCompletedAt
                    : updatedAt,
        });
    }

    // Now we can determine each user's last activity by looking at their bingos
    const lastActivityByUserId = new Map<string, string>();
    for (const bingo of bingos as UserBingoRow[]) {
        const stats = completedStatsByBingoId.get(bingo.id);
        if ((stats?.count ?? 0) >= bingo.grid_size) continue; // fully complete, not "active"

        const activityAt = stats?.lastCompletedAt ?? bingo.created_at;
        const existing = lastActivityByUserId.get(bingo.user_id);
        if (!existing || activityAt > existing) {
            lastActivityByUserId.set(bingo.user_id, activityAt);
        }
    }
    return lastActivityByUserId;
}

// Only the users who are both reachable (opted in, with a token)
// and actually due = inactive for 30+ days AND not already reminded within the last 30 days
export async function getDueReminders(
    db: SupabaseClient,
    now: Date = new Date(),
): Promise<DueReminder[]> {
    const lastActivityByUserId = await getLastActivityByUserId(db);
    if (lastActivityByUserId.size === 0) return [];

    const { data: profiles, error: profilesError } = await db
        .from("profiles")
        .select("id, expo_push_token, last_reminder_sent_at")
        .eq("notifications_enabled", true)
        .not("expo_push_token", "is", null)
        .in("id", Array.from(lastActivityByUserId.keys()));
    if (profilesError) throw profilesError;

    const thirtyDaysAgo = new Date(
        now.getTime() - 30 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const due: DueReminder[] = [];
    for (const profile of profiles ?? []) {
        const lastActivityAt = lastActivityByUserId.get(profile.id as string)!;
        const lastReminderSentAt = profile.last_reminder_sent_at as
            | string
            | null;
        const isInactive = lastActivityAt < thirtyDaysAgo;
        const notRecentlyReminded =
            !lastReminderSentAt || lastReminderSentAt < thirtyDaysAgo;
        if (isInactive && notRecentlyReminded) {
            due.push({
                userId: profile.id as string,
                expoPushToken: profile.expo_push_token as string,
            });
        }
    }
    return due;
}

export type PushResult = { success: boolean; error?: string };
export type PushSender = (expoPushToken: string) => Promise<PushResult>;

// Sends a single push notification to the given Expo push token.
export async function sendExpoPush(expoPushToken: string): Promise<PushResult> {
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({
            to: expoPushToken,
            title: "👀 On ne t'a pas vu·e depuis un moment",
            body: "Ça fait (déjà !) un mois que tu n'as pas coché de case dans ton bingo. Tes prochaines lectures t'attendent !",
        }),
    });
    if (!response.ok) {
        return { success: false, error: `HTTP ${response.status}` };
    }

    const result = await response.json();
    // Expo's push API returns `data` as an array of one ticket per message sent
    const ticket = Array.isArray(result?.data) ? result.data[0] : result?.data;
    if (ticket?.status !== "ok") {
        return {
            success: false,
            error: ticket?.message ?? "unknown Expo push error",
        };
    }
    return { success: true };
}

// Sends one push per due user, in parallel,
// and stamps the throttle (profiles.last_reminder_sent_at) regardless of push outcome.
// `sendPush` is overridable in tests so they never hit the real Expo API.
export async function sendInactivityReminders(
    db: SupabaseClient,
    sendPush: PushSender = sendExpoPush,
): Promise<{ sent: number; failed: number }> {
    const dueReminders = await getDueReminders(db);

    // Send all the pushes in parallel, but don't fail the whole batch if one fails.
    // Instead, we'll count the successes and failures and return that.
    const results = await Promise.allSettled(
        dueReminders.map(async (reminder) => {
            const result = await sendPush(reminder.expoPushToken);

            const { error } = await db
                .from("profiles")
                .update({ last_reminder_sent_at: new Date().toISOString() })
                .eq("id", reminder.userId);
            if (error) throw error;

            if (!result.success) {
                throw new Error(
                    `push failed for user ${reminder.userId}: ${result.error}`,
                );
            }
        }),
    );

    let sent = 0;
    let failed = 0;
    for (const result of results) {
        if (result.status === "fulfilled") {
            sent++;
        } else {
            failed++;
            console.error(result.reason);
        }
    }

    // Logged (not just returned) so the summary shows up in the Edge Function's logs
    // even though nothing reads the HTTP response pg_cron's net.http_post gets back.
    console.log(`send-inactivity-reminders: ${sent} sent, ${failed} failed`);

    return { sent, failed };
}
