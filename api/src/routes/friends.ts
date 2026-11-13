import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { USER_BADGE_SELECT } from "../services/badges.js";
import {
    acceptFriendRequest,
    assertFriendship,
    deleteFriendship,
    evaluateFriendshipBadge,
    listFriendships,
    searchProfiles,
    sendFriendRequest,
} from "../services/friends.js";
import { uuidParam } from "./schemas.js";

export const friendRoutes = Router();

friendRoutes.get("/friendships", requireAuth, async (req, res) => {
    res.json(await listFriendships(prisma, currentUser(req).id));
});

const friendRequest = z.object({ addressee_id: z.uuid() }).strict();

friendRoutes.post("/friendships", requireAuth, async (req, res) => {
    const { addressee_id } = friendRequest.parse(req.body);
    res.status(201).json(await sendFriendRequest(prisma, currentUser(req).id, addressee_id));
});

friendRoutes.post("/friendships/:id/accept", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await acceptFriendRequest(prisma, id, currentUser(req).id);
    res.status(204).end();
});

friendRoutes.delete("/friendships/:id", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await deleteFriendship(prisma, id, currentUser(req).id);
    res.status(204).end();
});

friendRoutes.post("/friendships/:id/evaluate-badges", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await evaluateFriendshipBadge(prisma, id, currentUser(req).id));
});

const searchQuery = z.object({ q: z.string().trim().min(2).max(40) });

// Limited: it lists usernames, so it shouldn't be scriptable into a full directory.
friendRoutes.get(
    "/profiles/search",
    requireAuth,
    rateLimit({ name: "profile-search", windowMs: 60_000, max: 30 }),
    async (req, res) => {
        const { q } = searchQuery.parse(req.query);
        res.json(await searchProfiles(prisma, currentUser(req).id, q));
    },
);

// Readable once a request exists either way, so a pending request shows who it's from.
friendRoutes.get("/friends/:id/profile", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await assertFriendship(prisma, currentUser(req).id, id, ["pending", "accepted"]);
    res.json(
        await prisma.profile.findUniqueOrThrow({
            where: { id },
            select: {
                id: true,
                username: true,
                favorite_book_title: true,
                favorite_book_author: true,
            },
        }),
    );
});

friendRoutes.get("/friends/:id/badges", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await assertFriendship(prisma, currentUser(req).id, id);
    res.json(
        await prisma.userBadge.findMany({
            where: { user_id: id },
            orderBy: { earned_at: "desc" },
            select: USER_BADGE_SELECT,
        }),
    );
});
