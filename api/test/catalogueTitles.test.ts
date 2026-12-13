import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { authorFromName, bestTitle } from "../src/lib/bookSources/normalize.js";
import type {
    BookCandidate,
    BookSources,
} from "../src/lib/bookSources/types.js";
import { prisma } from "../src/db/prisma.js";
import { importBook } from "../src/services/bookCatalogue.js";
import { createTestAuthor, trackForCleanup } from "./fixtures.js";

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

describe("importing an author known twice", () => {
    it("keeps each external id on the row that already holds it", async () => {
        const tag = randomUUID();
        const ark = `ark:/12148/${tag}`;
        const olKey = `OL${tag}A`;
        const [byBnf, byOl] = await Promise.all([
            createTestAuthor({ name: `Rowling ${tag}`, bnf_ark: ark }),
            createTestAuthor({ name: `J. K. Rowling ${tag}`, ol_key: olKey }),
        ]);
        const candidate = edition(
            `Harry Potter ${tag}`,
            `J. K. Rowling ${tag}`,
        );
        candidate.authors = [
            { ...candidate.authors[0]!, bnf_ark: ark, ol_key: olKey },
        ];

        await importAll([candidate]);

        const [bnfRow, olRow] = await Promise.all([
            prisma.author.findUniqueOrThrow({ where: { id: byBnf } }),
            prisma.author.findUniqueOrThrow({ where: { id: byOl } }),
        ]);
        expect(bnfRow.ol_key).toBeNull();
        expect(olRow.ol_key).toBe(olKey);
    });
});

describe("matching authors on import", () => {
    async function authorOf(candidate: BookCandidate) {
        const [ids] = await importAll([candidate]);
        const [link] = await prisma.workAuthor.findMany({
            where: { work_id: ids!.work_id },
        });
        return link!.author_id;
    }

    it("ignores spaces, punctuation and accents in names", async () => {
        const tag = randomUUID();
        const id = await createTestAuthor({ name: `J. K. Rowling ${tag}` });

        expect(
            await authorOf(edition(`Livre ${tag}`, `j.k. rowling ${tag}`)),
        ).toBe(id);
    });

    it("takes another Open Library id for an Open Library duplicate", async () => {
        const tag = randomUUID();
        const id = await createTestAuthor({
            name: `Stephen King ${tag}`,
            ol_key: `OL1${tag}A`,
        });
        const candidate = edition(`Cujo ${tag}`, `Stephen King ${tag}`);
        candidate.authors = [
            { ...candidate.authors[0]!, ol_key: `OL2${tag}A` },
        ];

        expect(await authorOf(candidate)).toBe(id);
    });

    it("keeps homonyms apart on another BnF id or contradicting dates", async () => {
        const tag = randomUUID();
        const name = `Alexandre Dumas ${tag}`;
        const father = await createTestAuthor({
            name,
            bnf_ark: `ark:/1${tag}`,
            birth_year: 1802,
        });
        const byArk = edition(`Livre A ${tag}`, name);
        byArk.authors = [{ ...byArk.authors[0]!, bnf_ark: `ark:/2${tag}` }];
        const byYear = edition(`Livre B ${tag}`, name);
        byYear.authors = [{ ...byYear.authors[0]!, birth_year: 1824 }];

        expect(await authorOf(byArk)).not.toBe(father);
        expect(await authorOf(byYear)).not.toBe(father);
    });
});
