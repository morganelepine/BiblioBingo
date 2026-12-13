import { setTimeout as sleep } from "node:timers/promises";
import type { Db } from "../../src/db/prisma.js";
import type { Prisma } from "../../src/generated/prisma/client.js";
import {
    bestTitle,
    normalizeText,
    titleKey,
} from "../../src/lib/bookSources/normalize.js";
import type { BookSources } from "../../src/lib/bookSources/types.js";
import {
    type CatalogueEntry,
    editionSnapshot,
    importBook,
    refreshDefaultBook,
    searchBooks,
} from "../../src/services/bookCatalogue.js";
import { readingsOf, shareWorkReview } from "../../src/services/workReview.js";

type Tx = Prisma.TransactionClient;

// Where a book typed before the catalogue lives. Each kind is linked like a
// pick in the app: book_id set, title/author (and cover when the edition has
// one) mirrored from the edition.
type Kind = "cell" | "suggestion" | "userBook" | "favorite" | "recommended";

type Row = {
    kind: Kind;
    id: string;
    userId: string | null;
    title: string;
    author: string | null;
};

type Group = { title: string; author: string | null; rows: Row[] };

export type LinkOptions = {
    dryRun: boolean;
    /** Stops after this many books (title + author), for a sample. */
    limit?: number;
    /** Only this account's books (a trial run); theme recommendations left out. */
    userId?: string;
    /** Between two books, to spare the sources' quotas. */
    pauseMs?: number;
    log?: (line: string) => void;
};

const words = (text: string) =>
    normalizeText(text)
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean);

async function unlinkedRows(db: Db, userId?: string): Promise<Row[]> {
    const ofUser = userId ? { user_bingo: { user_id: userId } } : {};
    const [cells, suggestions, userBooks, favorites, recommended] =
        await Promise.all([
            db.userBingoCell.findMany({
                where: { ...ofUser, book_id: null, book_title: { not: null } },
                select: {
                    id: true,
                    book_title: true,
                    book_author: true,
                    user_bingo: { select: { user_id: true } },
                },
            }),
            db.userBingoCell.findMany({
                where: {
                    ...ofUser,
                    suggested_book_id: null,
                    suggested_book_title: { not: null },
                },
                select: {
                    id: true,
                    suggested_book_title: true,
                    suggested_book_author: true,
                    user_bingo: { select: { user_id: true } },
                },
            }),
            db.userBook.findMany({
                where: {
                    book_id: null,
                    ...(userId ? { user_id: userId } : {}),
                },
                select: {
                    id: true,
                    user_id: true,
                    book_title: true,
                    book_author: true,
                },
            }),
            db.profile.findMany({
                where: {
                    ...(userId ? { id: userId } : {}),
                    favorite_book_id: null,
                    favorite_book_title: { not: null },
                },
                select: {
                    id: true,
                    favorite_book_title: true,
                    favorite_book_author: true,
                },
            }),
            // Nobody's own: left out of a run on one account.
            db.theme.findMany({
                where: {
                    ...(userId ? { id: { in: [] } } : {}),
                    recommended_book_id: null,
                    recommended_book_title: { not: null },
                },
                select: {
                    id: true,
                    recommended_book_title: true,
                    recommended_book_author: true,
                },
            }),
        ]);
    return [
        ...cells.map((c) => ({
            kind: "cell" as const,
            id: c.id,
            userId: c.user_bingo.user_id,
            title: c.book_title!,
            author: c.book_author,
        })),
        ...suggestions.map((c) => ({
            kind: "suggestion" as const,
            id: c.id,
            userId: c.user_bingo.user_id,
            title: c.suggested_book_title!,
            author: c.suggested_book_author,
        })),
        ...userBooks.map((b) => ({
            kind: "userBook" as const,
            id: b.id,
            userId: b.user_id,
            title: b.book_title,
            author: b.book_author,
        })),
        ...favorites.map((p) => ({
            kind: "favorite" as const,
            id: p.id,
            userId: p.id,
            title: p.favorite_book_title!,
            author: p.favorite_book_author,
        })),
        ...recommended.map((t) => ({
            kind: "recommended" as const,
            id: t.id,
            userId: null,
            title: t.recommended_book_title!,
            author: t.recommended_book_author,
        })),
    ];
}

// Same book typed differently: same title (but for article, case, accents)
// and same author words in any order.
function groupRows(rows: Row[]): Group[] {
    const groups = new Map<string, Row[]>();
    for (const row of rows) {
        if (!row.title.trim()) continue;
        const authorKey = words(row.author ?? "")
            .sort()
            .join(" ");
        const key = `${titleKey(row.title)}|${authorKey}`;
        groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return [...groups.values()].map((group) => ({
        title: bestTitle(group.map((row) => row.title.trim())),
        author: group.find((row) => row.author?.trim())?.author?.trim() ?? null,
        rows: group,
    }));
}

// Sure only when the title matches and every word of the typed author is in
// one of the result's authors ("Barjavel" for "René Barjavel").
function sureMatch(group: Group, entries: CatalogueEntry[]) {
    if (!group.author) return null;
    const typed = words(group.author);
    const key = titleKey(group.title);
    return (
        entries.find(
            (entry) =>
                titleKey(entry.title) === key &&
                entry.authors.some((name) => {
                    const known = words(name);
                    return typed.every((word) => known.includes(word));
                }),
        ) ?? null
    );
}

async function bookIdOf(db: Db, sources: BookSources, entry: CatalogueEntry) {
    if (entry.book_id) return entry.book_id;
    if (!entry.ref) return null;
    return (await importBook(db, sources, entry.ref)).book_id;
}

// Each reader's pair for the work once linked: their most recently saved
// reading of it, among those already linked and those about to be. Read before
// linking, which touches updated_at.
async function latestReviews(tx: Tx, workId: string, rows: Row[]) {
    const readers = new Set(
        rows
            .filter((row) => row.kind === "cell" || row.kind === "userBook")
            .map((row) => row.userId!),
    );
    const idsOf = (kind: Kind) =>
        rows.filter((row) => row.kind === kind).map((row) => row.id);
    const select = { book_rating: true, book_note: true, updated_at: true };
    const reviews = new Map<
        string,
        { book_rating: Prisma.Decimal | null; book_note: string | null }
    >();
    for (const userId of readers) {
        const where = readingsOf(userId, workId);
        const [cell, userBook] = await Promise.all([
            tx.userBingoCell.findFirst({
                where: {
                    completed: true,
                    user_bingo: { user_id: userId },
                    OR: [where.cells, { id: { in: idsOf("cell") } }],
                },
                orderBy: { updated_at: "desc" },
                select,
            }),
            tx.userBook.findFirst({
                where: {
                    user_id: userId,
                    status: "read",
                    OR: [where.userBooks, { id: { in: idsOf("userBook") } }],
                },
                orderBy: { updated_at: "desc" },
                select,
            }),
        ]);
        const latest = [cell, userBook]
            .filter((row) => row !== null)
            .sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime())[0];
        if (latest) reviews.set(userId, latest);
    }
    return reviews;
}

async function linkRows(tx: Tx, bookId: string, rows: Row[]) {
    const edition = await editionSnapshot(tx, bookId);
    // A reader may have logged the book twice with two ratings: the most
    // recently saved pair wins, as for any new reading of the work.
    const reviews = await latestReviews(tx, edition.work_id, rows);
    const cover = edition.cover_url ? { cover_url: edition.cover_url } : {};
    const ids = (kind: Kind) => ({
        id: {
            in: rows.filter((row) => row.kind === kind).map((row) => row.id),
        },
    });
    const book = {
        book_id: bookId,
        book_title: edition.title,
        book_author: edition.author,
        ...cover,
    };
    await tx.userBingoCell.updateMany({ where: ids("cell"), data: book });
    await tx.userBook.updateMany({ where: ids("userBook"), data: book });
    await tx.userBingoCell.updateMany({
        where: ids("suggestion"),
        data: {
            suggested_book_id: bookId,
            suggested_book_title: edition.title,
            suggested_book_author: edition.author,
            ...(edition.cover_url
                ? { suggested_cover_url: edition.cover_url }
                : {}),
        },
    });
    await tx.profile.updateMany({
        where: ids("favorite"),
        data: {
            favorite_book_id: bookId,
            favorite_book_title: edition.title,
            favorite_book_author: edition.author,
        },
    });
    await tx.theme.updateMany({
        where: ids("recommended"),
        data: {
            recommended_book_id: bookId,
            recommended_book_title: edition.title,
            recommended_book_author: edition.author,
        },
    });

    for (const [userId, review] of reviews) {
        await shareWorkReview(tx, userId, edition.work_id, review);
    }
    await refreshDefaultBook(tx, edition.work_id);
}

/**
 * Links every book typed before the catalogue to a catalogue edition: the
 * search's sure match, imported if needed. Without one the book stays as
 * typed: a manual work would hide it from a later search for the real one.
 * Rows already linked are skipped, so a run can be stopped and resumed.
 */
export async function linkReadings(
    db: Db,
    sources: BookSources,
    options: LinkOptions,
) {
    const log = options.log ?? console.log;
    const groups = groupRows(await unlinkedRows(db, options.userId)).slice(
        0,
        options.limit,
    );
    const counts = { matched: 0, unmatched: 0, rows: 0 };

    for (const [index, group] of groups.entries()) {
        const label = `"${group.title}"${group.author ? ` (${group.author})` : ""}`;
        const query = [group.title, group.author].filter(Boolean).join(" ");
        const match = sureMatch(group, await searchBooks(db, sources, query));
        log(
            `${match ? "match    " : "no match "} ${label} ×${group.rows.length}` +
                (match
                    ? ` → "${match.title}" (${match.authors.join(", ")})`
                    : ""),
        );
        if (!match) {
            counts.unmatched += 1;
            continue;
        }
        counts.matched += 1;
        counts.rows += group.rows.length;
        if (options.dryRun) continue;

        const bookId = await bookIdOf(db, sources, match);
        if (bookId) {
            await db.$transaction((tx) => linkRows(tx, bookId, group.rows));
        }
        if (options.pauseMs && index < groups.length - 1) {
            await sleep(options.pauseMs);
        }
    }
    return counts;
}
