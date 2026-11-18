import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { adminCatalogueRoutes } from "./adminCatalogue.js";
import { bookFields, uuidParam } from "./schemas.js";

// Backoffice routes.
export const adminRoutes = Router();
adminRoutes.use("/admin", requireAuth, requireAdmin);
adminRoutes.use(adminCatalogueRoutes);

// Every book logged on a grid, newest read first, with who logged it.
adminRoutes.get("/admin/completed-books", async (_req, res) => {
    const cells = await prisma.userBingoCell.findMany({
        where: { completed: true, book_title: { not: null } },
        orderBy: { read_at: "desc" },
        select: {
            id: true,
            book_title: true,
            book_author: true,
            book_rating: true,
            read_at: true,
            theme: { select: { id: true, label: true, category: true } },
            user_bingo: {
                select: {
                    template: { select: { id: true, title: true } },
                    user: {
                        select: { profile: { select: { username: true } } },
                    },
                },
            },
        },
    });
    res.json(
        cells.map(({ theme, user_bingo, ...cell }) => ({
            ...cell,
            username: user_bingo.user.profile?.username ?? null,
            theme_id: theme.id,
            theme_title: theme.label,
            theme_type: theme.category,
            grid_id: user_bingo.template.id,
            grid_title: user_bingo.template.title,
        })),
    );
});

const bookCorrection = z
    .object({
        book_title: bookFields.book_title,
        book_author: bookFields.book_author,
    })
    .strict();

// Fixes a typo in someone's logged book (title and author only).
adminRoutes.patch("/admin/cells/:id/book", async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    const { count } = await prisma.userBingoCell.updateMany({
        where: { id, completed: true, book_title: { not: null } },
        data: bookCorrection.parse(req.body),
    });
    if (count === 0) throw new HttpError(404, "Not found");
    res.status(204).end();
});
