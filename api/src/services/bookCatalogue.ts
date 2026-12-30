import * as Sentry from "@sentry/node";
import type { Db } from "../db/prisma.js";
import { Prisma, type BookSource } from "../generated/prisma/client.js";
import type {
    BookCandidate,
    BookSources,
    CandidateAuthor,
    ExternalSource,
    SearchHit,
    Subject,
} from "../lib/bookSources/index.js";
import {
    byPriority,
    type MergedCandidate,
    mergeCandidates,
    SOURCE_PRIORITY,
} from "../lib/bookSources/merge.js";
import {
    authorFromName,
    earliestYear,
    isBetterTitle,
    normalizeText,
    samePerson,
    tidyTitle,
    titleKey,
} from "../lib/bookSources/normalize.js";
import { isOpenLibraryCover } from "../lib/bookSources/openLibrary.js";
import { HttpError } from "../lib/httpError.js";

type Tx = Prisma.TransactionClient;

export type ImportRef =
    { isbn13: string } | { source: ExternalSource; source_id: string };

// One search result: a work already in the catalogue (work_id + its default edition)
// or a source hit to pass back to importBook (ref).
export type CatalogueEntry = {
    work_id: string | null;
    book_id: string | null;
    ref: ImportRef | null;
    title: string;
    authors: string[];
    cover_url: string | null;
    first_published_year: number | null;
    edition_count: number | null;
};

export type BookIds = { work_id: string; book_id: string };

export type ManualBookInput = {
    title: string;
    authors: string[];
    isbn13: string | null;
    publisher: string | null;
    page_count: number | null;
    published_year: number | null;
};

// What gets written: a merged source candidate or a manual entry.
type NewBook = Omit<BookCandidate, "source" | "source_id"> & {
    source: BookSource;
    source_id: string | null;
    description_source: BookSource | null;
};

const MAX_RESULTS = 15;
const LOCAL_RESULTS = 5;
// page_count is a SMALLINT with a > 0 CHECK; some sources send 0 or junk.
export const MAX_PAGES = 32767;

// A failing source is reported and skipped: the search still answers.
async function settled<T>(promises: Promise<T>[]): Promise<T[]> {
    const results = await Promise.allSettled(promises);
    return results.flatMap((result) => {
        if (result.status === "fulfilled") return [result.value];
        Sentry.captureException(result.reason, { level: "warning" });
        return [];
    });
}

const isUniqueViolation = (error: unknown) =>
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002";

// Words too common to tell two titles apart.
const STOP_WORDS = new Set(
    "le la les l un une des de du d et a au aux en the of an and".split(" "),
);

const words = (text: string) =>
    normalizeText(text)
        .split(/[^\p{L}\p{N}]+/u)
        .filter((word) => word && !STOP_WORDS.has(word));

// A typed word may be a prefix ("hiv" for "hiver"): the reader is often still typing.
const matchesSome = (typed: string, known: string[]) =>
    known.some((word) => word.startsWith(typed));

const share = (part: number, whole: number) => (whole ? part / whole : 0);

// The sources match whole words only: a word still being typed ("la nuit des t")
// would make them miss the book. The local search (substring) keeps it.
const MIN_SOURCE_WORD = 3;

function sourceQuery(query: string): string {
    const parts = query.trim().split(/\s+/);
    const last = parts.at(-1) ?? "";
    return parts.length > 1 && last.length < MIN_SOURCE_WORD
        ? parts.slice(0, -1).join(" ")
        : query;
}

// Sources match any word anywhere (summary, categories): "Un hiver cosy" also
// brings "Une sorcière en cuisine". Keep the results close to the best match,
// best first; a typo still leaves the partial matches.
const MIN_COVERAGE = 0.5;
const COVERAGE_GAP = 0.34;

function mostRelevant(
    entries: CatalogueEntry[],
    query: string,
): CatalogueEntry[] {
    const typed = words(query);
    if (!typed.length) return entries;
    const scored = entries.map((entry) => {
        const title = words(entry.title);
        const names = words(entry.authors.join(" "));
        const known = [...title, ...names];
        return {
            entry,
            // Share of the typed words found in the title or authors.
            score: share(
                typed.filter((word) => matchesSome(word, known)).length,
                typed.length,
            ),
            // Every typed word is in the authors: an author search.
            author: typed.every((word) => matchesSome(word, names)),
            // Share of the title made of typed words: "Mon hiver cosy" before
            // "Une cosy romance d'hiver dans une petite ville".
            fit: share(
                title.filter((word) =>
                    typed.some((typedWord) => word.startsWith(typedWord)),
                ).length,
                title.length,
            ),
        };
    });
    const best = Math.max(...scored.map(({ score }) => score));
    const threshold = Math.max(MIN_COVERAGE, best - COVERAGE_GAP);
    return (
        scored
            .filter(({ score }) => score >= threshold)
            // Among an author's books, the sources' order (popularity) stays.
            .sort(
                (a, b) =>
                    b.score - a.score ||
                    Number(b.author) - Number(a.author) ||
                    (a.author && b.author ? 0 : b.fit - a.fit),
            )
            .map(({ entry }) => entry)
    );
}

const dedupKey = (title: string, authors: string[]) =>
    `${titleKey(title)}|${normalizeText(authors[0] ?? "")}`;

// ============================================================
// Search
// ============================================================

export const workEntrySelect = {
    id: true,
    title: true,
    first_published_year: true,
    ol_work_key: true,
    default_book_id: true,
    default_book: { select: { cover_url: true } },
    authors: {
        orderBy: { position: "asc" },
        select: { author: { select: { name: true } } },
    },
    _count: { select: { editions: true } },
} satisfies Prisma.WorkSelect;

type WorkEntryRow = Prisma.WorkGetPayload<{ select: typeof workEntrySelect }>;

export function workEntry(work: WorkEntryRow): CatalogueEntry {
    return {
        work_id: work.id,
        book_id: work.default_book_id,
        ref: null,
        title: work.title,
        authors: work.authors.map(({ author }) => author.name),
        cover_url: work.default_book?.cover_url ?? null,
        first_published_year: work.first_published_year,
        edition_count: work._count.editions,
    };
}

function hitEntry(hit: SearchHit): CatalogueEntry {
    return {
        work_id: null,
        book_id: null,
        ref: hit.isbn13
            ? { isbn13: hit.isbn13 }
            : { source: hit.source, source_id: hit.source_id },
        title: tidyTitle(hit.title),
        authors: hit.authors,
        cover_url: hit.cover_url,
        first_published_year: hit.first_published_year,
        edition_count: hit.edition_count,
    };
}

// Shorter words can't use the trigram indexes, and say little about the book.
const MIN_LOCAL_WORD = 3;

// The works whose title or authors contain this text. A UNION (not OR + EXISTS)
// lets each branch use its trigram index on search_key(...) instead of scanning
// every work; search_key (lower + unaccent) matches the indexes' expression.
function worksContaining(text: string) {
    const pattern = `%${text.replace(/[\\%_]/g, String.raw`\$&`)}%`;
    return Prisma.sql`w.id IN (
        SELECT id FROM works WHERE search_key(title) LIKE search_key(${pattern})
        UNION
        SELECT wa.work_id FROM work_authors wa
        JOIN authors a ON a.id = wa.author_id
        WHERE search_key(a.name) LIKE search_key(${pattern}))`;
}

// Every typed word, in any order, in the title or the authors: "noël meurtre"
// finds "Toutes les fêtes de Noël commencent par un meurtre". A query made only
// of short or common words is looked for as a whole.
async function searchLocal(db: Db, query: string): Promise<CatalogueEntry[]> {
    const typed = words(query).filter((word) => word.length >= MIN_LOCAL_WORD);
    const conditions = (typed.length ? typed : [query]).map(worksContaining);
    const rows = await db.$queryRaw<{ id: string }[]>`
        SELECT w.id FROM works w
        WHERE ${Prisma.join(conditions, " AND ")}
        ORDER BY similarity(search_key(w.title), search_key(${query})) DESC
        LIMIT ${LOCAL_RESULTS}`;
    const works = await db.work.findMany({
        where: { id: { in: rows.map((row) => row.id) } },
        select: workEntrySelect,
    });
    const byId = new Map(works.map((work) => [work.id, work]));
    return rows.flatMap((row) => {
        const work = byId.get(row.id);
        return work ? [workEntry(work)] : [];
    });
}

const refIsbn = (entry: CatalogueEntry) =>
    entry.ref && "isbn13" in entry.ref ? entry.ref.isbn13 : null;

// Google and Open Library lack covers for many French editions, and Open Library's
// are often title pages; the BnF has the real ones.
// Asked only for the results actually returned, once filtered.
async function withMissingCovers(
    sources: BookSources,
    entries: CatalogueEntry[],
): Promise<CatalogueEntry[]> {
    const needsCover = (entry: CatalogueEntry) =>
        !entry.cover_url || isOpenLibraryCover(entry.cover_url);
    const isbns = entries.flatMap((entry) => {
        const isbn = refIsbn(entry);
        return needsCover(entry) && isbn ? [isbn] : [];
    });
    if (!isbns.length) return entries;
    const lookups = await settled(
        SOURCE_PRIORITY.flatMap((name) => {
            const coversByIsbn = sources[name].coversByIsbn;
            return coversByIsbn ? [coversByIsbn(isbns)] : [];
        }),
    );
    return entries.map((entry) => {
        const isbn = refIsbn(entry);
        if (!needsCover(entry) || !isbn) return entry;
        const cover = lookups.map((covers) => covers.get(isbn)).find(Boolean);
        return cover ? { ...entry, cover_url: cover } : entry;
    });
}

// Catalogue first (already chosen by readers), then Open Library (works),
// then Google Books (editions). Duplicates are dropped by work and by title + first author.
export async function searchBooks(
    db: Db,
    sources: BookSources,
    query: string,
): Promise<CatalogueEntry[]> {
    const [local, hitLists] = await Promise.all([
        searchLocal(db, query),
        settled(
            SOURCE_PRIORITY.flatMap((name) => {
                const search = sources[name].search;
                return search ? [search(sourceQuery(query))] : [];
            }),
        ),
    ]);
    const hits = hitLists.flat();

    const olKeys = hits.flatMap((hit) =>
        hit.ol_work_key ? [hit.ol_work_key] : [],
    );
    const knownWorks = olKeys.length
        ? await db.work.findMany({
              where: { ol_work_key: { in: olKeys } },
              select: workEntrySelect,
          })
        : [];
    const knownByKey = new Map(
        knownWorks.map((work) => [work.ol_work_key!, work]),
    );

    const entries: CatalogueEntry[] = [];
    const seen = new Set<string>();
    // Same work, same edition (two sources, spelled differently) or same title + author.
    const add = (entry: CatalogueEntry) => {
        const keys = [
            dedupKey(entry.title, entry.authors),
            entry.work_id,
            refIsbn(entry),
        ].filter((key): key is string => key !== null);
        if (keys.some((key) => seen.has(key))) return;
        keys.forEach((key) => seen.add(key));
        entries.push(entry);
    };
    local.forEach(add);
    for (const hit of hits) {
        const known = hit.ol_work_key
            ? knownByKey.get(hit.ol_work_key)
            : undefined;
        add(known ? workEntry(known) : hitEntry(hit));
    }
    return withMissingCovers(
        sources,
        mostRelevant(entries, query).slice(0, MAX_RESULTS),
    );
}

// A scanned ISBN: the exact edition, from the catalogue or merged from the sources.
export async function lookupIsbn(
    db: Db,
    sources: BookSources,
    isbn13: string,
): Promise<CatalogueEntry | null> {
    const known = await editionEntry(db, { isbn13 });
    if (known) return known;
    const candidate = await resolveCandidate(sources, { isbn13 });
    if (!candidate) return null;
    // A scan is as good as a pick: importing now spares the sources a second
    // round of calls when the book is added.
    const { book_id } = await insertOnce(db, candidate, null);
    return editionEntry(db, { id: book_id });
}

async function editionEntry(
    db: Db,
    where: Prisma.BookWhereUniqueInput,
): Promise<CatalogueEntry | null> {
    const book = await db.book.findUnique({
        where,
        select: {
            id: true,
            title: true,
            cover_url: true,
            work: { select: workEntrySelect },
        },
    });
    if (!book) return null;
    return {
        ...workEntry(book.work),
        book_id: book.id,
        title: book.title,
        cover_url: book.cover_url,
    };
}

// ============================================================
// Import (only when a reader picks a result)
// ============================================================

// The picked edition, completed with what the other sources know about its ISBN.
async function resolveCandidate(
    sources: BookSources,
    ref: ImportRef,
): Promise<MergedCandidate | null> {
    const primary =
        "isbn13" in ref ? null : await sources[ref.source].byId(ref.source_id);
    const isbn13 = "isbn13" in ref ? ref.isbn13 : primary?.isbn13;
    if (!isbn13) return primary && mergeCandidates(primary, [primary]);

    const others = await settled(
        SOURCE_PRIORITY.filter((name) => name !== primary?.source).map((name) =>
            sources[name].byIsbn(isbn13),
        ),
    );
    const found = [primary, ...others].filter(
        (candidate): candidate is BookCandidate => candidate !== null,
    );
    if (!found.length) return null;
    return mergeCandidates(primary ?? [...found].sort(byPriority)[0]!, found);
}

async function findBook(
    db: Tx,
    ref: {
        isbn13?: string | null;
        source?: BookSource;
        source_id?: string | null;
    },
): Promise<BookIds | null> {
    const or: Prisma.BookWhereInput[] = [];
    if (ref.isbn13) or.push({ isbn13: ref.isbn13 });
    if (ref.source && ref.source_id)
        or.push({ source: ref.source, source_id: ref.source_id });
    if (!or.length) return null;
    const book = await db.book.findFirst({
        where: { OR: or },
        select: { id: true, work_id: true },
    });
    return book ? { book_id: book.id, work_id: book.work_id } : null;
}

const authorMarks = {
    id: true,
    bnf_ark: true,
    ol_key: true,
    birth_year: true,
    death_year: true,
} as const;

type AuthorMarks = Prisma.AuthorGetPayload<{ select: typeof authorMarks }>;

// External ids win when present (the BnF's first), else a namesake that is
// the same person (samePerson).
async function findOrCreateAuthor(
    tx: Tx,
    author: CandidateAuthor,
): Promise<string> {
    const byId: Prisma.AuthorWhereInput[] = [
        ...(author.bnf_ark ? [{ bnf_ark: author.bnf_ark }] : []),
        ...(author.ol_key ? [{ ol_key: author.ol_key }] : []),
    ];
    const holders = byId.length
        ? await tx.author.findMany({
              where: { OR: byId },
              orderBy: { created_at: "asc" },
              select: authorMarks,
          })
        : [];
    const existing =
        holders.find((row) => row.bnf_ark && row.bnf_ark === author.bnf_ark) ??
        holders[0] ??
        (await namesakes(tx, author.name)).find((row) =>
            samePerson(row, author),
        );
    if (!existing) {
        const created = await tx.author.create({
            data: {
                name: author.name,
                bnf_ark: author.bnf_ark,
                ol_key: author.ol_key,
                birth_year: author.birth_year,
                death_year: author.death_year,
            },
            select: { id: true },
        });
        return created.id;
    }
    // An id another row already holds stays there: the same person found
    // once by the BnF and once by Open Library is two rows until merged.
    const freeId = (field: "bnf_ark" | "ol_key") =>
        existing[field] ??
        (holders.some(
            (row) => row.id !== existing.id && row[field] === author[field],
        )
            ? null
            : author[field]);
    const missing = {
        bnf_ark: freeId("bnf_ark"),
        ol_key: freeId("ol_key"),
        birth_year: existing.birth_year ?? author.birth_year,
        death_year: existing.death_year ?? author.death_year,
    };
    if (
        (Object.keys(missing) as (keyof typeof missing)[]).some(
            (key) => missing[key] !== existing[key],
        )
    ) {
        await tx.author.update({ where: { id: existing.id }, data: missing });
    }
    return existing.id;
}

// Same key as nameKey(), oldest first. Unindexed, and only run when no
// external id matched: authors are few next to readings.
function namesakes(tx: Tx, name: string) {
    return tx.$queryRaw<AuthorMarks[]>`
        SELECT id, bnf_ark, ol_key, birth_year, death_year FROM authors
        WHERE regexp_replace(search_key(name), '[^[:alnum:]]+', '', 'g')
            = regexp_replace(search_key(${name}), '[^[:alnum:]]+', '', 'g')
        ORDER BY created_at`;
}

// Same Open Library work, else same title (but for article, case and accents)
// and first author. Without an author, a title alone is too weak a match
// ("Journal", "Mémoires"…).
async function findOrCreateWork(tx: Tx, book: NewBook): Promise<string> {
    if (book.ol_work_key) {
        const work = await tx.work.findUnique({
            where: { ol_work_key: book.ol_work_key },
            select: { id: true },
        });
        if (work) return work.id;
    }
    const firstAuthor = book.authors[0]?.name;
    if (firstAuthor) {
        // A handful of works per author: the title is compared here, not in SQL.
        const byAuthor = await tx.work.findMany({
            where: {
                authors: {
                    some: {
                        author: {
                            name: { equals: firstAuthor, mode: "insensitive" },
                        },
                    },
                },
                ...(book.ol_work_key ? { ol_work_key: null } : {}),
            },
            select: { id: true, title: true },
        });
        const key = titleKey(book.title);
        const work = byAuthor.find(
            (candidate) => titleKey(candidate.title) === key,
        );
        if (work) {
            if (book.ol_work_key) {
                await tx.work.update({
                    where: { id: work.id },
                    data: { ol_work_key: book.ol_work_key },
                });
            }
            return work.id;
        }
    }

    const work = await tx.work.create({
        data: {
            title: book.title,
            first_published_year: book.first_published_year,
            ol_work_key: book.ol_work_key,
        },
        select: { id: true },
    });
    const authorIds: string[] = [];
    for (const author of book.authors) {
        const id = await findOrCreateAuthor(tx, author);
        if (!authorIds.includes(id)) authorIds.push(id);
    }
    await tx.workAuthor.createMany({
        data: authorIds.map((author_id, position) => ({
            work_id: work.id,
            author_id,
            position,
        })),
    });
    return work.id;
}

// Curated vocabularies (BnF Rameau, Google's categories) count double:
// Open Library subjects are free tags, often about one edition or an adaptation.
const SUBJECT_WEIGHT: Record<ExternalSource, number> = {
    bnf: 2,
    google_books: 2,
    open_library: 1,
};
const MIN_GENRE_SCORE = 2;
const MAX_GENRES = 3;

// Whole words only: "polar" must not match "polaris".
const asWords = (value: string) =>
    ` ${normalizeText(value)
        .replace(/[^a-z0-9]+/g, " ")
        .trim()} `;

// Each genre scores the weight of the subjects it matches.
// Only dominant genres are kept: a stray subject next to many strong ones is noise
// (Le Petit Prince: "Drama" once, against 7 "Juvenile fiction"-like subjects).
function matchGenres(
    subjects: Subject[],
    genres: { id: string; match_keywords: string[] }[],
): string[] {
    const prepared = subjects.map((subject) => ({
        text: asWords(subject.label),
        weight: SUBJECT_WEIGHT[subject.source],
    }));
    const scored = genres.map((genre) => {
        const keywords = genre.match_keywords.map(asWords);
        const score = prepared
            .filter((subject) =>
                keywords.some((keyword) => subject.text.includes(keyword)),
            )
            .reduce((sum, subject) => sum + subject.weight, 0);
        return { id: genre.id, score };
    });
    const top = Math.max(0, ...scored.map((genre) => genre.score));
    const threshold = Math.max(MIN_GENRE_SCORE, top / 3);
    return scored
        .filter((genre) => genre.score >= threshold)
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_GENRES)
        .map((genre) => genre.id);
}

// Fills what the work is missing; never overwrites (admin edits included),
// except the first publication year, which can only move earlier, and a title
// missing its article or in capitals, which gives way to the complete one.
async function completeWork(
    tx: Tx,
    workId: string,
    book: NewBook,
): Promise<void> {
    const work = await tx.work.findUniqueOrThrow({
        where: { id: workId },
        select: {
            title: true,
            description: true,
            first_published_year: true,
            _count: { select: { genres: true } },
        },
    });
    const data: Prisma.WorkUpdateInput = {};
    if (isBetterTitle(book.title, work.title)) data.title = book.title;
    if (!work.description && book.description) {
        data.description = book.description;
        data.description_source = book.description_source;
    }
    const firstYear = earliestYear(
        work.first_published_year,
        book.first_published_year,
        book.published_year,
    );
    if (firstYear !== work.first_published_year) {
        data.first_published_year = firstYear;
    }
    if (Object.keys(data).length) {
        await tx.work.update({ where: { id: workId }, data });
    }

    if (work._count.genres || !book.subjects.length) return;
    const genres = await tx.genre.findMany({
        select: { id: true, match_keywords: true },
    });
    const genreIds = matchGenres(book.subjects, genres);
    if (genreIds.length) {
        await tx.workGenre.createMany({
            data: genreIds.map((genre_id) => ({ work_id: workId, genre_id })),
        });
    }
}

async function createBook(
    tx: Tx,
    book: NewBook,
    createdBy: string | null,
): Promise<BookIds> {
    const workId = await findOrCreateWork(tx, book);
    const pageCount =
        book.page_count && book.page_count > 0 && book.page_count <= MAX_PAGES
            ? book.page_count
            : null;
    const created = await tx.book.create({
        data: {
            work_id: workId,
            isbn13: book.isbn13,
            title: book.title,
            subtitle: book.subtitle,
            publisher: book.publisher,
            collection: book.collection,
            format: book.format,
            page_count: pageCount,
            language: book.language,
            published_year: book.published_year,
            cover_url: book.cover_url,
            source: book.source,
            source_id: book.source_id,
            created_by: createdBy,
        },
        select: { id: true },
    });
    await completeWork(tx, workId, book);
    await refreshDefaultBook(tx, workId);
    return { work_id: workId, book_id: created.id };
}

// Two readers importing the same edition at once: the loser reuses the winner's row.
async function insertOnce(
    db: Db,
    book: NewBook,
    createdBy: string | null,
): Promise<BookIds> {
    try {
        return await db.$transaction(
            async (tx) =>
                (await findBook(tx, book)) ?? createBook(tx, book, createdBy),
        );
    } catch (error) {
        if (!isUniqueViolation(error)) throw error;
        const existing = await findBook(db, book);
        if (!existing) throw error;
        return existing;
    }
}

export async function importBook(
    db: Db,
    sources: BookSources,
    ref: ImportRef,
): Promise<BookIds> {
    const known = await findBook(db, ref);
    if (known) return known;
    const candidate = await resolveCandidate(sources, ref);
    if (!candidate) throw new HttpError(404, "Livre introuvable");
    return insertOnce(db, candidate, null);
}

// A book no source knows. Attached to an existing work when title and author match.
export async function createManualBook(
    db: Db,
    userId: string,
    input: ManualBookInput,
): Promise<BookIds> {
    return insertOnce(
        db,
        {
            source: "manual",
            source_id: null,
            isbn13: input.isbn13,
            title: input.title,
            subtitle: null,
            authors: input.authors.map(authorFromName),
            publisher: input.publisher,
            collection: null,
            format: null,
            page_count: input.page_count,
            language: null,
            published_year: input.published_year,
            cover_url: null,
            description: null,
            description_source: null,
            subjects: [],
            ol_work_key: null,
            first_published_year: input.published_year,
        },
        userId,
    );
}

// What a cell or a reading copies from the edition it points to.
export async function editionSnapshot(db: Tx, bookId: string) {
    const edition = await db.book.findUnique({
        where: { id: bookId },
        select: {
            work_id: true,
            title: true,
            cover_url: true,
            work: {
                select: {
                    authors: {
                        orderBy: { position: "asc" },
                        select: { author: { select: { name: true } } },
                    },
                },
            },
        },
    });
    if (!edition) throw new HttpError(404, "Livre introuvable");
    const authors = edition.work.authors.map(({ author }) => author.name);
    return {
        work_id: edition.work_id,
        title: edition.title,
        author: authors.length ? authors.join(", ") : null,
        cover_url: edition.cover_url,
    };
}

// ============================================================
// Default edition
// ============================================================

// Moves the caller's readings of a work (cells and library books) to one of
// its editions, mirroring its title, author and cover like a fresh pick would.
// An edition without a cover keeps the cover the reading already had.
export async function setMyEdition(db: Db, userId: string, bookId: string) {
    return db.$transaction(async (tx) => {
        const edition = await editionSnapshot(tx, bookId);
        const data = {
            book_id: bookId,
            book_title: edition.title,
            book_author: edition.author,
            ...(edition.cover_url ? { cover_url: edition.cover_url } : {}),
        };
        const otherEditions = {
            book: { work_id: edition.work_id },
            book_id: { not: bookId },
        };
        const cells = await tx.userBingoCell.updateMany({
            where: { ...otherEditions, user_bingo: { user_id: userId } },
            data,
        });
        const userBooks = await tx.userBook.updateMany({
            where: { ...otherEditions, user_id: userId },
            data,
        });
        await refreshDefaultBook(tx, edition.work_id);
        return { cells: cells.count, user_books: userBooks.count };
    });
}

const compareScores = (a: number[], b: number[]) => {
    for (let index = 0; index < a.length; index++) {
        if (a[index] !== b[index]) return a[index]! - b[index]!;
    }
    return 0;
};

// Most picked by readers, then a French edition with a cover, then the newest.
// Also after a cell or a reading starts pointing to one of the work's editions.
export async function refreshDefaultBook(
    db: Tx,
    workId: string | null,
): Promise<void> {
    if (!workId) return;
    const editions = await db.book.findMany({
        where: { work_id: workId },
        select: {
            id: true,
            language: true,
            cover_url: true,
            published_year: true,
            _count: { select: { user_bingo_cells: true, user_books: true } },
        },
    });
    const [best] = editions
        .map((edition) => ({
            id: edition.id,
            score: [
                edition._count.user_bingo_cells + edition._count.user_books,
                edition.language === "fr" && edition.cover_url ? 1 : 0,
                edition.published_year ?? 0,
            ],
        }))
        .sort((a, b) => compareScores(b.score, a.score));
    if (!best) return;
    await db.work.updateMany({
        where: {
            id: workId,
            OR: [
                { default_book_id: null },
                { default_book_id: { not: best.id } },
            ],
        },
        data: { default_book_id: best.id },
    });
}
