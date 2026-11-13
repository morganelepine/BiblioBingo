import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { evaluateCellBadges } from "../services/evaluateCellBadges.js";

export const cellRoutes = Router();

const cellParams = z.object({ id: z.uuid() });

// After a cell changed.
cellRoutes.post("/cells/:id/evaluate-badges", requireAuth, async (req, res) => {
    const { id } = cellParams.parse(req.params);
    res.json(await evaluateCellBadges(prisma, id, currentUser(req).id));
});
