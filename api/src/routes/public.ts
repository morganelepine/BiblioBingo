import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { publicCache } from "../middleware/cache.js";
import {
    currentConstantEdition,
    STARTING_GRID_SIZE,
} from "../services/templates.js";

// Readable without an account: version gate, guest mode, home screen.
// publicCache is set per route: a router-level .use() would also run
// for every other route mounted after this router.
export const publicRoutes = Router();

publicRoutes.get("/app-version", publicCache, async (_req, res) => {
    const requirements = await prisma.appVersionRequirement.findUnique({
        where: { id: 1 },
        select: {
            min_supported_version: true,
            latest_version: true,
            update_message: true,
            store_url_ios: true,
            store_url_android: true,
        },
    });
    if (!requirements) throw new HttpError(404, "Not found");
    res.json(requirements);
});

// The grid shown to signed-out visitors, or null if no edition is in force.
publicRoutes.get("/templates/guest", publicCache, async (_req, res) => {
    const template = await prisma.bingoTemplate.findFirst({
        ...currentConstantEdition(STARTING_GRID_SIZE),
        select: {
            id: true,
            title: true,
            grid_size: true,
            created_at: true,
            updated_at: true,
            cells: {
                orderBy: { position: "asc" },
                select: { position: true, theme_id: true, theme: true },
            },
        },
    });
    res.json(template);
});

const templatesQuery = z.object({ kind: z.literal("thematic") });

// Past, current and upcoming thematic grids: the app shows their status.
publicRoutes.get("/templates", publicCache, async (req, res) => {
    const { kind } = templatesQuery.parse(req.query);
    const templates = await prisma.bingoTemplate.findMany({
        where: { kind, archived_at: null },
        orderBy: { valid_from: "asc" },
        select: {
            id: true,
            title: true,
            grid_size: true,
            valid_from: true,
            valid_until: true,
        },
    });
    res.json(templates);
});

// Everyone's favourite books, anonymous and shuffled.
publicRoutes.get("/favorite-books", publicCache, async (_req, res) => {
    const books = await prisma.$queryRaw<
        { book_title: string; book_author: string }[]
    >`
        SELECT favorite_book_title AS book_title, favorite_book_author AS book_author
        FROM profiles
        WHERE favorite_book_title IS NOT NULL AND favorite_book_author IS NOT NULL
        ORDER BY random()`;
    res.json(books);
});
