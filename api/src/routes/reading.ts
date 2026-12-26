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
import { assertFriendship } from "../services/friends.js";
import { getReadGenres } from "../services/readingStats.js";
import { getReadingSessionStats } from "../services/readingSessions.js";
import { localDay, uuidParam } from "./schemas.js";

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

const yearQuery = z
    .object({ year: z.coerce.number().int().min(2000).max(2100) })
    .strict();

readingRoutes.get("/reading-genres", requireAuth, async (req, res) => {
    const { year } = yearQuery.parse(req.query);
    res.json(await getReadGenres(prisma, currentUser(req).id, year));
});

// Private: never offered on a friend's stats.
readingRoutes.get("/reading-sessions/stats", requireAuth, async (req, res) => {
    const { year } = yearQuery.parse(req.query);
    res.json(await getReadingSessionStats(prisma, currentUser(req).id, year));
});

readingRoutes.get("/friends/:id/reading-genres", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    const { year } = yearQuery.parse(req.query);
    await assertFriendship(prisma, currentUser(req).id, id);
    res.json(await getReadGenres(prisma, id, year));
});

readingRoutes.put("/reading-days/:day", requireAuth, async (req, res) => {
    const { day } = z.object({ day: localDay }).parse(req.params);
    res.json(await checkIn(prisma, currentUser(req).id, day));
});

readingRoutes.delete("/reading-days/:day", requireAuth, async (req, res) => {
    const { day } = z.object({ day: localDay }).parse(req.params);
    res.json(await undoCheckIn(prisma, currentUser(req).id, day));
});
