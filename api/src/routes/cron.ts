import * as Sentry from "@sentry/node";
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { sendExpoPush } from "../lib/expoPush.js";
import { requireCron } from "../middleware/auth.js";
import { renewConstantBingos, sendInactivityReminders } from "../services/cron.js";

// Called by Vercel Schedules (vercel.json), with the CRON_SECRET bearer.
export const cronRoutes = Router();
cronRoutes.use("/cron", requireCron);

// Nothing reads a schedule's response: every run logs its summary (empty
// runs included), and partial failures go to Sentry without failing the run.
function report(job: string, result: { failed: number }): void {
    console.log(`${job}: ${JSON.stringify(result)}`);
    if (result.failed > 0) {
        Sentry.captureMessage(`${job}: ${result.failed} failed`, "warning");
    }
}

cronRoutes.get("/cron/renew-constant-bingo", async (_req, res) => {
    const result = await renewConstantBingos(prisma);
    report("renew-constant-bingo", result);
    res.json(result);
});

cronRoutes.get("/cron/send-inactivity-reminders", async (_req, res) => {
    const result = await sendInactivityReminders(prisma, sendExpoPush);
    report("send-inactivity-reminders", result);
    res.json(result);
});
