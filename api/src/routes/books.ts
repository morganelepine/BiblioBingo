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
        // Sent when finished today: the last pages count in today's log.
        today: localDay.optional(),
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

// The device's clock may run a little ahead of the server's.
const CLOCK_SKEW_MS = 5 * 60 * 1000;
const MAX_SESSION_SECONDS = 24 * 60 * 60;

// A timed reading, timed on the device; pauses are left out of its duration.
const readingSession = z
    .object({
        started_at: readAt,
        ended_at: readAt.refine(
            (date) => date.getTime() <= Date.now() + CLOCK_SKEW_MS,
            "ended_at is in the future",
        ),
        duration_seconds: z.number().int().min(1).max(MAX_SESSION_SECONDS),
        start_page: pageNumber.min(0),
    })
    .strict()
    .refine(
        (session) =>
            session.duration_seconds * 1000 <=
            session.ended_at.getTime() - session.started_at.getTime(),
        "duration_seconds is longer than the session",
    );

const progress = z
    .object({
        current_page: pageNumber.min(0).optional(),
        page_total: pageNumber.min(1).nullish(),
        started_at: readAt
            .refine((date) => date <= new Date(), "started_at is in the future")
            .optional(),
        today: localDay.optional(),
        session: readingSession.optional(),
    })
    .strict()
    .refine(
        (body) => body.current_page !== undefined || body.started_at,
        "Nothing to update",
    )
    // The page and the reader's day travel together to the service.
    .transform(({ current_page, page_total, today, started_at, session }, ctx) => {
        if (current_page === undefined) {
            if (session) {
                ctx.addIssue({
                    code: "custom",
                    message: "current_page is required with session",
                });
                return z.NEVER;
            }
            return { started_at };
        }
        if (!today) {
            ctx.addIssue({
                code: "custom",
                message: "today is required with current_page",
            });
            return z.NEVER;
        }
        if (session && session.start_page > current_page) {
            ctx.addIssue({
                code: "custom",
                message: "start_page is past current_page",
            });
            return z.NEVER;
        }
        return { started_at, page: { current_page, page_total, today }, session };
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
