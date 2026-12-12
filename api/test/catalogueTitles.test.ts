import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { authorFromName, bestTitle } from "../src/lib/bookSources/normalize.js";
import type {
    BookCandidate,
    BookSources,
} from "../src/lib/bookSources/types.js";
import { prisma } from "../src/db/prisma.js";
import { importBook } from "../src/services/bookCatalogue.js";
import { trackForCleanup } from "./fixtures.js";

describe("bestTitle", () => {
    it("prefers the title with its article, then not in capitals", () => {
        expect(bestTitle(["Nuit des Temps", "La Nuit des temps"])).toBe(
            "La Nuit des temps",
        );
        expect(bestTitle(["NUIT DES TEMPS", "Nuit des temps"])).toBe(
            "Nuit des temps",
        );
        expect(bestTitle(["LA NUIT DES TEMPS"])).toBe("La nuit des temps");
    });

    it("keeps the first title when the others are another book", () => {
        expect(bestTitle(["Nuit des temps", "La Nuit étoilée"])).toBe(
            "Nuit des temps",
        );
    });
});

function edition(title: string, author: string): BookCandidate {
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
        cover_url: null,
        description: null,
        subjects: [],
        ol_work_key: null,
        first_published_year: null,
    };
}

// Google ids only: byId answers with the edition registered under that id.
function sourcesOf(editions: BookCandidate[]): BookSources {
    const byId = async (id: string) =>
        editions.find((candidate) => candidate.source_id === id) ?? null;
    const none = async () => null;
    return {
        bnf: { byId: none, byIsbn: none },
        open_library: { byId: none, byIsbn: none },
        google_books: { byId, byIsbn: none },
    };
}

async function importAll(editions: BookCandidate[]) {
    const sources = sourcesOf(editions);
    const ids = [];
    for (const candidate of editions) {
        ids.push(
            await importBook(prisma, sources, {
                source: "google_books",
                source_id: candidate.source_id,
            }),
        );
    }
    for (const { work_id } of ids) trackForCleanup("works", work_id);
    const authors = await prisma.workAuthor.findMany({
        where: { work_id: { in: ids.map(({ work_id }) => work_id) } },
        select: { author_id: true },
    });
    for (const { author_id } of authors) trackForCleanup("authors", author_id);
    return ids;
}

describe("importing editions whose titles differ by article or case", () => {
    it("attaches them to one work, titled with the most complete form", async () => {
        const author = `Barjavel ${randomUUID()}`;
        const [shouted, bare, full] = await importAll([
            edition("NUIT DES TEMPS", author),
            edition("Nuit des Temps", author),
            edition("La Nuit des temps", author),
        ]);

        expect(bare!.work_id).toBe(shouted!.work_id);
        expect(full!.work_id).toBe(shouted!.work_id);
        const work = await prisma.work.findUniqueOrThrow({
            where: { id: shouted!.work_id },
            select: { title: true },
        });
        expect(work.title).toBe("La Nuit des temps");
        const book = await prisma.book.findUniqueOrThrow({
            where: { id: shouted!.book_id },
            select: { title: true },
        });
        expect(book.title).toBe("Nuit des temps");
    });

    it("keeps another title by the same author as another work", async () => {
        const author = `Barjavel ${randomUUID()}`;
        const [night, star] = await importAll([
            edition("La Nuit des temps", author),
            edition("La Nuit étoilée", author),
        ]);
        expect(star!.work_id).not.toBe(night!.work_id);
    });
});
