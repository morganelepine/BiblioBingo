import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import {
    addUserBook,
    applyUserBook,
    deleteUserBook,
    finishUserBook,
    listGridBooks,
    listUserBooks,
    setAsideUserBook,
    setReadingProgress,
    startUserBook,
    updateUserBook,
} from "../services/books.js";
import { assertFriendship } from "../services/friends.js";
import {
    bookFields,
    bookRating,
    cellTarget,
    localDay,
    optionalText,
    readAt,
    uuidParam,
} from "./schemas.js";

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
    .object({ ...bookFields, status: z.enum(["read", "idea", "reading"]) })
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

bookRoutes.post("/user-books/:id/start", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await startUserBook(prisma, currentUser(req).id, id));
});

bookRoutes.post("/user-books/:id/set-aside", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(await setAsideUserBook(prisma, currentUser(req).id, id));
});

const finished = z
    .object({
        book_rating: bookRating.nullish(),
        book_note: optionalText(500),
        read_at: readAt,
    })
    .strict();

bookRoutes.post("/user-books/:id/finish", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(
        await finishUserBook(prisma, currentUser(req).id, id, finished.parse(req.body)),
    );
});

// SMALLINT columns.
const pageNumber = z.number().int().max(32767);

const progress = z
    .object({
        current_page: pageNumber.min(0).optional(),
        page_total: pageNumber.min(1).nullish(),
        started_at: readAt
            .refine((date) => date <= new Date(), "started_at is in the future")
            .optional(),
        today: localDay.optional(),
    })
    .strict()
    .refine(
        (body) => body.current_page !== undefined || body.started_at,
        "Nothing to update",
    )
    // The page and the reader's day travel together to the service.
    .transform(({ current_page, page_total, today, started_at }, ctx) => {
        if (current_page === undefined) return { started_at };
        if (!today) {
            ctx.addIssue({
                code: "custom",
                message: "today is required with current_page",
            });
            return z.NEVER;
        }
        return { started_at, page: { current_page, page_total, today } };
    });

bookRoutes.put("/user-books/:id/progress", requireAuth, async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    res.json(
        await setReadingProgress(
            prisma,
            currentUser(req).id,
            id,
            progress.parse(req.body),
        ),
    );
});
