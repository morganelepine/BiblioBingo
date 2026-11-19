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
    suggestBook,
} from "../services/cells.js";
import { assertFriendship } from "../services/friends.js";
import {
    addThematicBingo,
    extendExpiredBingo,
    removeBingo,
    resizeMainBingo,
} from "../services/gridLifecycle.js";
import { bookFields, cellPosition, cellTarget, uuidParam } from "./schemas.js";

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

const suggestion = z
    .object({
        suggested_book_id: bookFields.book_id,
        suggested_book_title: bookFields.book_title,
        suggested_book_author: bookFields.book_author,
        suggested_cover_url: bookFields.cover_url,
    })
    .strict();

bingoRoutes.put(
    "/bingos/:id/cells/:position/suggestion",
    requireAuth,
    async (req, res) => {
        const { id, position } = cellParams.parse(req.params);
        const cell = await suggestBook(
            prisma,
            currentUser(req).id,
            id,
            position,
            suggestion.parse(req.body),
        );
        res.json(cell);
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

bingoRoutes.post("/bingos/:id/extend", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await extendExpiredBingo(prisma, currentUser(req).id, id));
});
