import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { deleteAccount } from "../services/account.js";
import {
    evaluateFavoriteBookBadge,
    OWN_PROFILE_SELECT,
    respondToReviewPrompt,
    updateOwnProfile,
} from "../services/profile.js";
import { USER_BADGE_SELECT } from "../services/badges.js";

export const meRoutes = Router();
meRoutes.use("/me", requireAuth);

// Deletes the account and all its data, for good.
meRoutes.delete("/me", async (req, res) => {
    await deleteAccount(prisma, currentUser(req).id);
    res.status(204).end();
});

meRoutes.get("/me", async (req, res) => {
    const profile = await prisma.profile.findUnique({
        where: { id: currentUser(req).id },
        select: OWN_PROFILE_SELECT,
    });
    if (!profile) throw new HttpError(404, "Not found");
    res.json(profile);
});

const text = (max: number) => z.string().trim().min(1).max(max);

// strict(): any other key (is_admin, review_prompt_*, main_user_bingo_id…) is a 400.
const profileChanges = z
    .object({
        username: text(40),
        favorite_book_title: text(200),
        favorite_book_author: text(200),
        show_book_covers: z.boolean(),
        notifications_enabled: z.boolean(),
        expo_push_token: text(200),
    })
    .partial()
    .strict()
    .refine(
        (changes) =>
            (changes.favorite_book_title === undefined) ===
            (changes.favorite_book_author === undefined),
        { message: "A favourite book needs both a title and an author" },
    );

// Returns the updated profile, sparing the app a refetch.
meRoutes.patch("/me", async (req, res) => {
    const changes = profileChanges.parse(req.body);
    res.json(await updateOwnProfile(prisma, currentUser(req).id, changes));
});

meRoutes.post("/me/favorite-book/evaluate-badges", async (req, res) => {
    res.json(await evaluateFavoriteBookBadge(prisma, currentUser(req).id));
});

const reviewPromptAnswer = z.object({
    liked: z.boolean(),
    feedback: z.string().max(2000).nullish(),
});

meRoutes.post("/me/review-prompt", async (req, res) => {
    const { liked, feedback } = reviewPromptAnswer.parse(req.body);
    await respondToReviewPrompt(prisma, currentUser(req).id, liked, feedback ?? null);
    res.status(204).end();
});

meRoutes.get("/me/badges", async (req, res) => {
    const badges = await prisma.userBadge.findMany({
        where: { user_id: currentUser(req).id },
        orderBy: { earned_at: "desc" },
        select: USER_BADGE_SELECT,
    });
    res.json(badges);
});
