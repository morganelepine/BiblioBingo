import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { bookSources } from "../lib/bookSources/index.js";
import { toIsbn13 } from "../lib/isbn.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { bookSearchCache } from "../middleware/cache.js";
import { rateLimit } from "../middleware/rateLimit.js";
import {
    createManualBook,
    importBook,
    lookupIsbn,
    searchBooks,
} from "../services/bookCatalogue.js";
import { getAuthor, getWork } from "../services/catalogueViews.js";
import { optionalText, uuidParam } from "./schemas.js";

// The shared book catalogue: search, import of a picked result, work and author pages.
export const bookCatalogueRoutes = Router();

// Each uncached search or import calls up to three external sources.
const searchLimit = rateLimit({
    name: "book-search",
    windowMs: 60_000,
    max: 30,
});
const importLimit = rateLimit({
    name: "book-import",
    windowMs: 60_000,
    max: 20,
});

const isbn = z
    .string()
    .max(20)
    .transform((value) => toIsbn13(value))
    .refine((value): value is string => value !== null, "Invalid ISBN");

const searchQuery = z.object({ q: z.string().trim().min(2).max(200) });

bookCatalogueRoutes.get(
    "/catalogue/search",
    requireAuth,
    searchLimit,
    bookSearchCache,
    async (req, res) => {
        const { q } = searchQuery.parse(req.query);
        res.json(await searchBooks(prisma, bookSources, q));
    },
);

bookCatalogueRoutes.get(
    "/catalogue/isbn/:isbn",
    requireAuth,
    searchLimit,
    bookSearchCache,
    async (req, res) => {
        const params = z.object({ isbn }).parse(req.params);
        const entry = await lookupIsbn(prisma, bookSources, params.isbn);
        if (!entry) throw new HttpError(404, "Livre introuvable");
        res.json(entry);
    },
);

// What a search result carries in `ref`.
const importRef = z.union([
    z.object({ isbn13: isbn }).strict(),
    z
        .object({
            source: z.enum(["bnf", "open_library", "google_books"]),
            source_id: z.string().min(1).max(200),
        })
        .strict(),
]);

// Returns the edition's ids, to send as book_id when logging the book.
bookCatalogueRoutes.post(
    "/catalogue/import",
    requireAuth,
    importLimit,
    async (req, res) => {
        res.status(201).json(
            await importBook(prisma, bookSources, importRef.parse(req.body)),
        );
    },
);

const manualBook = z
    .object({
        title: z.string().trim().min(1).max(300),
        authors: z.array(z.string().trim().min(1).max(300)).max(10),
        isbn13: isbn.nullish().transform((value) => value ?? null),
        publisher: optionalText(300),
        page_count: z
            .number()
            .int()
            .min(1)
            .max(32767)
            .nullish()
            .transform((value) => value ?? null),
        published_year: z
            .number()
            .int()
            .min(1000)
            .max(new Date().getFullYear() + 1)
            .nullish()
            .transform((value) => value ?? null),
    })
    .strict();

bookCatalogueRoutes.post(
    "/catalogue/manual",
    requireAuth,
    importLimit,
    async (req, res) => {
        res.status(201).json(
            await createManualBook(
                prisma,
                currentUser(req).id,
                manualBook.parse(req.body),
            ),
        );
    },
);

bookCatalogueRoutes.get(
    "/catalogue/works/:id",
    requireAuth,
    async (req, res) => {
        const { id } = uuidParam.parse(req.params);
        res.json(await getWork(prisma, id));
    },
);

const authorPage = z.object({
    page: z.coerce.number().int().min(0).max(1000).default(0),
});

bookCatalogueRoutes.get(
    "/catalogue/authors/:id",
    requireAuth,
    async (req, res) => {
        const { id } = uuidParam.parse(req.params);
        const { page } = authorPage.parse(req.query);
        res.json(await getAuthor(prisma, id, page));
    },
);
