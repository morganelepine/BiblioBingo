import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import {
    checkIn,
    getReadingMonth,
    getReadingStreak,
    undoCheckIn,
} from "../services/readingStreak.js";
import { localDay } from "./schemas.js";

export const readingRoutes = Router();

readingRoutes.get("/reading-streak", requireAuth, async (req, res) => {
    const { today } = z.object({ today: localDay }).strict().parse(req.query);
    res.json(await getReadingStreak(prisma, currentUser(req).id, today));
});

// The pages logged each day of a month, as YYYY-MM.
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

readingRoutes.get("/reading-days", requireAuth, async (req, res) => {
    const query = z.object({ month }).strict().parse(req.query);
    res.json(await getReadingMonth(prisma, currentUser(req).id, query.month));
});

readingRoutes.put("/reading-days/:day", requireAuth, async (req, res) => {
    const { day } = z.object({ day: localDay }).parse(req.params);
    res.json(await checkIn(prisma, currentUser(req).id, day));
});

readingRoutes.delete("/reading-days/:day", requireAuth, async (req, res) => {
    const { day } = z.object({ day: localDay }).parse(req.params);
    res.json(await undoCheckIn(prisma, currentUser(req).id, day));
});
