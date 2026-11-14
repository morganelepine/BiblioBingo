import type { Db } from "../db/prisma.js";
import type { PushSender } from "../lib/expoPush.js";
import { startOfTodayUtc } from "./bingos.js";
import { lockProfile } from "./locks.js";
import { currentConstantEdition, STARTING_GRID_SIZE } from "./templates.js";

const DAY = 24 * 60 * 60 * 1000;

// Once the constant edition of someone's main grid has expired, starts them
// on a new main grid: the current edition at the starting size (12), whatever
// size they had grown the old one to. Waits while that edition isn't published.
// The old grid stays, listed among expired grids; cards earned for its size are kept.
// Idempotent: a renewed user no longer points at an expired edition.
export async function renewConstantBingos(
    db: Db,
): Promise<{ renewed: number; failed: number }> {
    const today = startOfTodayUtc();
    const [due, edition] = await Promise.all([
        db.profile.findMany({
            where: {
                main_user_bingo: {
                    template: { kind: "constant", valid_until: { lt: today } },
                },
            },
            select: { id: true, main_user_bingo_id: true },
        }),
        db.bingoTemplate.findFirst({
            ...currentConstantEdition(STARTING_GRID_SIZE, today),
            select: { id: true, title: true },
        }),
    ]);
    if (!edition) return { renewed: 0, failed: 0 };

    const renewals = due.map(({ id: userId, main_user_bingo_id: expiredId }) =>
        db.$transaction(async (tx) => {
            // Re-read once locked: a concurrent run may have renewed it already.
            const profile = await lockProfile(tx, userId);
            if (profile?.main_user_bingo_id !== expiredId) return;

            const bingo = await tx.userBingo.create({
                data: {
                    user_id: userId,
                    template_id: edition.id,
                    title: edition.title,
                    grid_size: STARTING_GRID_SIZE,
                },
                select: { id: true },
            });
            await tx.profile.update({
                where: { id: userId },
                data: {
                    main_user_bingo_id: bingo.id,
                    main_grid_size: STARTING_GRID_SIZE,
                },
            });
        }),
    );

    const results = await Promise.allSettled(renewals);
    const failures = results.filter((result) => result.status === "rejected");
    for (const failure of failures) console.error(failure.reason);
    // Logged so the summary shows in Vercel's logs: nothing reads the schedule's response.
    const outcome = {
        renewed: results.length - failures.length,
        failed: failures.length,
    };
    console.log(
        `renew-constant-bingo: ${outcome.renewed} renewed, ${outcome.failed} failed`,
    );
    return outcome;
}

const REMINDER = {
    title: "👀 On ne t'a pas vu·e depuis un moment",
    body: "Ça fait (déjà !) un mois que tu n'as pas coché de case dans ton bingo. Tes prochaines lectures t'attendent !",
};

// Claims the users due a reminder: opted in, inactive for 30 days and not
// reminded in the last 30 days. Last activity = latest completed cell, or
// creation, of their unfinished grids (a finished grid isn't waiting for anything).
// Claiming stamps last_reminder_sent_at in the same statement: a run executed
// twice at once (schedules may retry) gets each user only once, because the
// second UPDATE re-checks the stamp once the first one has committed.
export function claimDueReminders(db: Db, now = new Date()) {
    const monthAgo = new Date(now.getTime() - 30 * DAY);
    return db.$queryRaw<{ id: string; expo_push_token: string }[]>`
        WITH grids AS (
            SELECT b.user_id,
                   coalesce(max(c.updated_at) FILTER (WHERE c.completed), b.created_at) AS last_activity
            FROM user_bingos b
            LEFT JOIN user_bingo_cells c ON c.user_bingo_id = b.id
            WHERE NOT b.is_archived
            GROUP BY b.id
            HAVING count(c.id) FILTER (WHERE c.completed) < b.grid_size
        ),
        inactive AS (
            SELECT user_id FROM grids
            GROUP BY user_id
            HAVING max(last_activity) < ${monthAgo}
        )
        UPDATE profiles p
        SET last_reminder_sent_at = ${now}
        FROM inactive
        WHERE p.id = inactive.user_id
          AND p.notifications_enabled
          AND p.expo_push_token IS NOT NULL
          AND (p.last_reminder_sent_at IS NULL OR p.last_reminder_sent_at < ${monthAgo})
        RETURNING p.id, p.expo_push_token`;
}

// One push per claimed user. Already stamped, whatever the push outcome:
// a failing token is retried next month, not daily.
export async function sendInactivityReminders(
    db: Db,
    sendPush: PushSender,
): Promise<{ sent: number; failed: number }> {
    const due = await claimDueReminders(db);
    if (due.length === 0) return { sent: 0, failed: 0 };

    const results = await sendPush(
        due.map((user) => ({ to: user.expo_push_token, ...REMINDER })),
    );

    const failures = results.flatMap((result, index) =>
        result.success
            ? []
            : [`push failed for user ${due[index]!.id}: ${result.error}`],
    );
    for (const failure of failures) console.error(failure);
    const outcome = {
        sent: due.length - failures.length,
        failed: failures.length,
    };
    console.log(
        `send-inactivity-reminders: ${outcome.sent} sent, ${outcome.failed} failed`,
    );
    return outcome;
}
