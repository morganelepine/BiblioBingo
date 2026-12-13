import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import {
    assertCurrentDay,
    checkIn,
    getReadingStreak,
    parseDay,
    undoCheckIn,
} from "../services/readingStreak.js";

export const readingRoutes = Router();

// The client's local date: the server can't know the reader's time zone.
const localDay = z.iso.date().transform((day) => {
    const date = parseDay(day);
    assertCurrentDay(date);
    return date;
});

readingRoutes.get("/reading-streak", requireAuth, async (req, res) => {
    const { today } = z.object({ today: localDay }).strict().parse(req.query);
    res.json(await getReadingStreak(prisma, currentUser(req).id, today));
});

readingRoutes.put("/reading-days/:day", requireAuth, async (req, res) => {
    const { day } = z.object({ day: localDay }).parse(req.params);
    res.json(await checkIn(prisma, currentUser(req).id, day));
});

readingRoutes.delete("/reading-days/:day", requireAuth, async (req, res) => {
    const { day } = z.object({ day: localDay }).parse(req.params);
    res.json(await undoCheckIn(prisma, currentUser(req).id, day));
});
