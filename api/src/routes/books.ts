import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import {
    addUserBook,
    applyUserBook,
    deleteUserBook,
    listGridBooks,
    listUserBooks,
    updateUserBook,
} from "../services/books.js";
import { assertFriendship } from "../services/friends.js";
import { bookFields, cellTarget, uuidParam } from "./schemas.js";

export const bookRoutes = Router();

bookRoutes.get("/books", requireAuth, async (req, res) => {
    res.json(await listGridBooks(prisma, currentUser(req).id, "owner"));
});

bookRoutes.get("/user-books", requireAuth, async (req, res) => {
    res.json(await listUserBooks(prisma, currentUser(req).id, "owner"));
});

bookRoutes.get("/friends/:id/books", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await assertFriendship(prisma, currentUser(req).id, id);
    res.json(await listGridBooks(prisma, id, "friend"));
});

bookRoutes.get("/friends/:id/user-books", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await assertFriendship(prisma, currentUser(req).id, id);
    res.json(await listUserBooks(prisma, id, "friend"));
});

const book = z.object(bookFields).strict();
const newUserBook = z
    .object({ ...bookFields, status: z.enum(["read", "idea"]) })
    .strict();

bookRoutes.post("/user-books", requireAuth, async (req, res) => {
    const { status, ...fields } = newUserBook.parse(req.body);
    res.status(201).json(
        await addUserBook(prisma, currentUser(req).id, status, fields),
    );
});

bookRoutes.patch("/user-books/:id", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(
        await updateUserBook(
            prisma,
            currentUser(req).id,
            id,
            book.parse(req.body),
        ),
    );
});

// Returns the cell the idea was unpinned from, if any.
bookRoutes.delete("/user-books/:id", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await deleteUserBook(prisma, currentUser(req).id, id));
});

bookRoutes.post("/user-books/:id/apply", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    const target = cellTarget.parse(req.body);
    res.json(
        await applyUserBook(prisma, currentUser(req).id, id, {
            bingoId: target.user_bingo_id,
            position: target.position,
        }),
    );
});
