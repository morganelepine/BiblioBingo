import * as Sentry from "@sentry/node";
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { sendExpoPush } from "../lib/expoPush.js";
import { requireCron } from "../middleware/auth.js";
import { renewConstantBingos, sendInactivityReminders } from "../services/cron.js";

// Called by Vercel Schedules (vercel.json), with the CRON_SECRET bearer.
export const cronRoutes = Router();
cronRoutes.use("/cron", requireCron);

// Partial failures don't fail the run: they're reported to Sentry instead,
// since nothing reads the response.
function reportFailures(job: string, failed: number): void {
    if (failed > 0) Sentry.captureMessage(`${job}: ${failed} failed`, "warning");
}

cronRoutes.get("/cron/renew-constant-bingo", async (_req, res) => {
    const result = await renewConstantBingos(prisma);
    reportFailures("renew-constant-bingo", result.failed);
    res.json(result);
});

cronRoutes.get("/cron/send-inactivity-reminders", async (_req, res) => {
    const result = await sendInactivityReminders(prisma, sendExpoPush);
    reportFailures("send-inactivity-reminders", result.failed);
    res.json(result);
});
