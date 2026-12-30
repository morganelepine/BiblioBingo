import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import {
    listOwnCards,
    moveJokerCard,
    playFlashbackCard,
    playJokerCard,
    playRecoCard,
} from "../services/cards.js";
import { listSwapThemes, playSwapCard } from "../services/themeSwap.js";
import { cellTarget } from "./schemas.js";

export const cardRoutes = Router();

const toTarget = (body: z.infer<typeof cellTarget>) => ({
    bingoId: body.user_bingo_id,
    position: body.position,
});

cardRoutes.get("/me/cards", requireAuth, async (req, res) => {
    res.json(await listOwnCards(prisma, currentUser(req).id));
});

// Returns the completed cell.
cardRoutes.post("/cards/joker/use", requireAuth, async (req, res) => {
    const target = toTarget(cellTarget.parse(req.body));
    res.json(await playJokerCard(prisma, currentUser(req).id, target));
});

const jokerMove = cellTarget.extend({ source_cell_id: z.uuid() }).strict();

// Returns the newly completed cell (the source one is gone).
cardRoutes.post("/cards/joker/move", requireAuth, async (req, res) => {
    const { source_cell_id, ...target } = jokerMove.parse(req.body);
    res.json(
        await moveJokerCard(prisma, currentUser(req).id, source_cell_id, toTarget(target)),
    );
});

const recoUse = z.object({ theme_id: z.uuid() }).strict();

cardRoutes.post("/cards/reco/use", requireAuth, async (req, res) => {
    const { theme_id } = recoUse.parse(req.body);
    res.json(await playRecoCard(prisma, currentUser(req).id, theme_id));
});

// The themes a cell can be swapped to: drawing one is free, keeping it isn't.
cardRoutes.get("/cards/swap/themes", requireAuth, async (req, res) => {
    const target = toTarget(cellTarget.parse(req.query));
    res.json(await listSwapThemes(prisma, currentUser(req).id, target));
});

const swapUse = cellTarget.extend({ theme_id: z.uuid() }).strict();

// Returns the cell's new theme.
cardRoutes.post("/cards/swap/use", requireAuth, async (req, res) => {
    const { theme_id, ...target } = swapUse.parse(req.body);
    res.json(await playSwapCard(prisma, currentUser(req).id, toTarget(target), theme_id));
});

const flashbackPlay = cellTarget.extend({ user_book_id: z.uuid() }).strict();

// Returns the completed cell.
cardRoutes.post("/cards/flashback/play", requireAuth, async (req, res) => {
    const { user_book_id, ...target } = flashbackPlay.parse(req.body);
    res.json(
        await playFlashbackCard(prisma, currentUser(req).id, user_book_id, toTarget(target)),
    );
});
