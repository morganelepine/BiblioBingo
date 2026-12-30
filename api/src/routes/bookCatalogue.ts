import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { bookSources } from "../lib/bookSources/index.js";
import { toIsbn13 } from "../lib/isbn.js";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { bookSearchCache } from "../middleware/cache.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { EXTERNAL_SOURCES } from "../lib/bookSources/types.js";
import {
    createManualBook,
    MAX_PAGES,
    importBook,
    lookupIsbn,
    searchBooks,
    setMyEdition,
} from "../services/bookCatalogue.js";
import {
    getAuthor,
    getBookPage,
    getThemeBooks,
    getWork,
} from "../services/catalogueViews.js";
import { rateWork } from "../services/workReview.js";
import { bookRating, optionalText, orNull, uuidParam } from "./schemas.js";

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
    // An unknown ISBN is imported into the catalogue right away.
    importLimit,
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
            source: z.enum(EXTERNAL_SOURCES),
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
        isbn13: orNull(isbn),
        publisher: optionalText(300),
        page_count: orNull(z.number().int().min(1).max(MAX_PAGES)),
        published_year: orNull(
            z
                .number()
                .int()
                .min(1000)
                .max(new Date().getFullYear() + 1),
        ),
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

// Not CDN-cached: it carries the caller's own readings.
bookCatalogueRoutes.get(
    "/catalogue/books/:id",
    requireAuth,
    async (req, res) => {
        const { id } = uuidParam.parse(req.params);
        res.json(await getBookPage(prisma, currentUser(req).id, id));
    },
);

// Not CDN-cached: the caller's own readings are left out.
bookCatalogueRoutes.get(
    "/catalogue/themes/:id/books",
    requireAuth,
    async (req, res) => {
        const { id } = uuidParam.parse(req.params);
        res.json(await getThemeBooks(prisma, currentUser(req).id, id));
    },
);

// The edition the caller read: all their readings of the work move to it.
bookCatalogueRoutes.put(
    "/catalogue/books/:id/mine",
    requireAuth,
    async (req, res) => {
        const { id } = uuidParam.parse(req.params);
        res.json(await setMyEdition(prisma, currentUser(req).id, id));
    },
);

const myRating = z
    .object({ book_rating: bookRating })
    .strict();

// One rating per work: it goes on all the caller's readings of it.
bookCatalogueRoutes.put(
    "/catalogue/books/:id/my-rating",
    requireAuth,
    async (req, res) => {
        const { id } = uuidParam.parse(req.params);
        const { book_rating } = myRating.parse(req.body);
        res.json(await rateWork(prisma, currentUser(req).id, id, book_rating));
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
