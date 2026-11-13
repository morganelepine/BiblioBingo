import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";

// Admin-managed catalogues, readable by any signed-in user.
export const catalogueRoutes = Router();

catalogueRoutes.get("/badges", requireAuth, async (_req, res) => {
    const badges = await prisma.badge.findMany({
        orderBy: { created_at: "asc" },
        select: {
            id: true,
            code: true,
            label: true,
            description: true,
            icon: true,
            criteria: true,
        },
    });
    res.json(badges);
});

catalogueRoutes.get("/cards", requireAuth, async (_req, res) => {
    const cards = await prisma.card.findMany({
        orderBy: { created_at: "asc" },
        select: {
            id: true,
            code: true,
            label: true,
            description: true,
            icon: true,
            coming_soon: true,
        },
    });
    res.json(cards);
});
