import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { listBingos } from "../services/bingos.js";
import {
    clearCell,
    clearSuggestion,
    editBook,
    logBook,
    moveBook,
} from "../services/cells.js";
import {
    createCustomBingo,
    CUSTOM_GRID_SIZES,
    setCustomBingoArchived,
    updateCustomBingo,
} from "../services/customGrids.js";
import { assertFriendship } from "../services/friends.js";
import {
    addThematicBingo,
    extendExpiredBingo,
    removeBingo,
    resizeMainBingo,
} from "../services/gridLifecycle.js";
import { bookFields, cellPosition, cellTarget, orNull, uuidParam } from "./schemas.js";

export const bingoRoutes = Router();

const cellParams = z.object({ id: z.uuid(), position: cellPosition });

bingoRoutes.get("/bingos", requireAuth, async (req, res) => {
    res.json(await listBingos(prisma, currentUser(req).id, "owner"));
});

bingoRoutes.get("/friends/:id/bingos", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await assertFriendship(prisma, currentUser(req).id, id);
    res.json(await listBingos(prisma, id, "friend"));
});

const book = z.object(bookFields).strict();

bingoRoutes.put(
    "/bingos/:id/cells/:position",
    requireAuth,
    async (req, res) => {
        const { id, position } = cellParams.parse(req.params);
        res.json(
            await logBook(
                prisma,
                currentUser(req).id,
                id,
                position,
                book.parse(req.body),
            ),
        );
    },
);

bingoRoutes.patch("/cells/:id/book", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(
        await editBook(prisma, currentUser(req).id, id, book.parse(req.body)),
    );
});

// Returns the book put back in the library, if the cell had one.
bingoRoutes.delete(
    "/bingos/:id/cells/:position",
    requireAuth,
    async (req, res) => {
        const { id, position } = cellParams.parse(req.params);
        res.json(await clearCell(prisma, currentUser(req).id, id, position));
    },
);

bingoRoutes.post("/cells/:id/move", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    const target = cellTarget.parse(req.body);
    const cell = await moveBook(prisma, currentUser(req).id, id, {
        bingoId: target.user_bingo_id,
        position: target.position,
    });
    res.json(cell);
});

bingoRoutes.delete("/cells/:id/suggestion", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await clearSuggestion(prisma, currentUser(req).id, id);
    res.status(204).end();
});

// Returns the books put back in the library.
bingoRoutes.delete("/bingos/:id", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await removeBingo(prisma, currentUser(req).id, id));
});

const mainSize = z
    .object({ grid_size: z.union([6, 12, 24, 36, 48, 60].map((size) => z.literal(size))) })
    .strict();

bingoRoutes.patch("/bingos/main", requireAuth, async (req, res) => {
    const { grid_size } = mainSize.parse(req.body);
    await resizeMainBingo(prisma, currentUser(req).id, grid_size);
    res.status(204).end();
});

const thematicGrid = z
    .object({ template_id: z.uuid(), use_grid_card: z.boolean().default(false) })
    .strict();

bingoRoutes.post("/bingos/thematic", requireAuth, async (req, res) => {
    const { template_id, use_grid_card } = thematicGrid.parse(req.body);
    res.status(201).json(
        await addThematicBingo(prisma, currentUser(req).id, template_id, use_grid_card),
    );
});

const customTitle = z.string().trim().min(1).max(60);

const customGrid = z
    .object({
        title: customTitle,
        theme_ids: z
            .array(z.uuid())
            .refine(
                (ids) => (CUSTOM_GRID_SIZES as readonly number[]).includes(ids.length),
                "Invalid grid size",
            )
            .refine((ids) => new Set(ids).size === ids.length, "Duplicate theme"),
        valid_until: orNull(
            z.iso.date().transform((value) => new Date(value)),
        ),
    })
    .strict();

bingoRoutes.post("/bingos/custom", requireAuth, async (req, res) => {
    res.status(201).json(
        await createCustomBingo(prisma, currentUser(req).id, customGrid.parse(req.body)),
    );
});

const customChanges = z
    .object({
        title: customTitle.optional(),
        themes: z
            .array(z.object({ position: cellPosition, theme_id: z.uuid() }).strict())
            .max(Math.max(...CUSTOM_GRID_SIZES))
            .refine(
                (cells) =>
                    new Set(cells.map((cell) => cell.position)).size === cells.length,
                "Duplicate position",
            )
            .optional(),
    })
    .strict();

bingoRoutes.patch("/bingos/custom/:id", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await updateCustomBingo(
        prisma,
        currentUser(req).id,
        id,
        customChanges.parse(req.body),
    );
    res.status(204).end();
});

bingoRoutes.put("/bingos/custom/:id/archive", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await setCustomBingoArchived(prisma, currentUser(req).id, id, true);
    res.status(204).end();
});

bingoRoutes.delete("/bingos/custom/:id/archive", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await setCustomBingoArchived(prisma, currentUser(req).id, id, false);
    res.status(204).end();
});

bingoRoutes.post("/bingos/:id/extend", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await extendExpiredBingo(prisma, currentUser(req).id, id));
});
