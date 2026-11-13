import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { evaluateCellBadges } from "../services/evaluateCellBadges.js";
import { uuidParam } from "./schemas.js";

export const cellRoutes = Router();

// After a cell changed.
cellRoutes.post("/cells/:id/evaluate-badges", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await evaluateCellBadges(prisma, id, currentUser(req).id));
});
