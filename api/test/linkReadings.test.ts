import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { linkReadings } from "../scripts/linkReadings/link.js";
import { prisma } from "../src/db/prisma.js";
import { authorFromName } from "../src/lib/bookSources/normalize.js";
import type {
    BookCandidate,
    BookSources,
} from "../src/lib/bookSources/types.js";
import {
    createTestCell,
    createTestGrid,
    createTestUser,
    trackForCleanup,
} from "./fixtures.js";

function candidate(title: string, author: string): BookCandidate {
    return {
        source: "google_books",
        source_id: randomUUID(),
        isbn13: null,
        title,
        subtitle: null,
        authors: [authorFromName(author)],
        publisher: null,
        collection: null,
        format: null,
        page_count: null,
        language: "fr",
        published_year: null,
        cover_url: "https://example.org/cover.jpg",
        description: null,
        subjects: [],
        ol_work_key: null,
        first_published_year: null,
    };
}

// One Google volume, found by search and read back by id.
function sourcesWith(candidate: BookCandidate): BookSources {
    const none = async () => null;
    return {
        bnf: { byId: none, byIsbn: none },
        open_library: { byId: none, byIsbn: none },
        google_books: {
            byId: async (id) => (id === candidate.source_id ? candidate : null),
            byIsbn: none,
            search: async () => [
                {
                    source: "google_books",
                    source_id: candidate.source_id,
                    isbn13: null,
                    title: candidate.title,
                    authors: candidate.authors.map((author) => author.name),
                    cover_url: candidate.cover_url,
                    first_published_year: null,
                    edition_count: null,
                    ol_work_key: null,
                },
            ],
        },
    };
}

async function trackWorkOf(bookId: string | null) {
    const book = await prisma.book.findUniqueOrThrow({
        where: { id: bookId! },
        select: { work_id: true, work: { select: { authors: true } } },
    });
    trackForCleanup("works", book.work_id);
    for (const { author_id } of book.work.authors) {
        trackForCleanup("authors", author_id);
    }
}

describe("linkReadings", () => {
    it("links sure matches to the catalogue and leaves the rest as typed", async () => {
        const tag = randomUUID().slice(0, 8);
        const title = `La Nuit des temps ${tag}`;
        const sources = sourcesWith(candidate(title, `René Barjavel${tag}`));
        const user = await createTestUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: `NUIT DES TEMPS ${tag}`,
            book_author: `barjavel${tag}`,
            book_rating: 3,
        });
        const read = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "read",
                book_title: `la nuit des temps ${tag}`,
                book_author: `Barjavel${tag}`,
                book_rating: 5,
            },
        });
        const unknown = await prisma.userBook.create({
            data: {
                user_id: user.id,
                status: "idea",
                book_title: `Livre inconnu ${tag}`,
                book_author: `Personne ${tag}`,
            },
        });

        await linkReadings(prisma, sources, { dryRun: true, log: () => {} });
        const untouched = await prisma.userBook.findUniqueOrThrow({
            where: { id: read.id },
        });
        expect(untouched.book_id).toBeNull();

        await linkReadings(prisma, sources, { dryRun: false, log: () => {} });

        const cell = await prisma.userBingoCell.findUniqueOrThrow({
            where: { id: cellId },
        });
        const linked = await prisma.userBook.findUniqueOrThrow({
            where: { id: read.id },
        });
        const manual = await prisma.userBook.findUniqueOrThrow({
            where: { id: unknown.id },
        });
        await trackWorkOf(cell.book_id);

        expect(cell.book_id).not.toBeNull();
        expect(linked.book_id).toBe(cell.book_id);
        expect(cell).toMatchObject({
            book_title: title,
            book_author: `René Barjavel${tag}`,
            cover_url: "https://example.org/cover.jpg",
        });
        // The library book was saved last: its rating wins.
        expect(cell.book_rating?.toNumber()).toBe(5);

        // No sure match: left as typed, to be searched again later.
        expect(manual).toMatchObject({
            book_id: null,
            book_title: `Livre inconnu ${tag}`,
        });
    });

    it("leaves the other accounts alone on a run for one account", async () => {
        const tag = randomUUID().slice(0, 8);
        const sources = sourcesWith(
            candidate(`Titre ${tag}`, `Autrice ${tag}`),
        );
        const [me, someone] = [await createTestUser(), await createTestUser()];
        const book = {
            status: "idea" as const,
            book_title: `Titre ${tag}`,
            book_author: `Autrice ${tag}`,
        };
        const mine = await prisma.userBook.create({
            data: { ...book, user_id: me.id },
        });
        const theirs = await prisma.userBook.create({
            data: { ...book, user_id: someone.id },
        });

        await linkReadings(prisma, sources, {
            dryRun: false,
            userId: me.id,
            log: () => {},
        });

        const linked = await prisma.userBook.findUniqueOrThrow({
            where: { id: mine.id },
        });
        await trackWorkOf(linked.book_id);
        const other = await prisma.userBook.findUniqueOrThrow({
            where: { id: theirs.id },
        });
        expect(linked.book_id).not.toBeNull();
        expect(other.book_id).toBeNull();
    });
});
