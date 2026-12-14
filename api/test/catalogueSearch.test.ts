import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { BookSources } from "../src/lib/bookSources/types.js";
import { prisma } from "../src/db/prisma.js";
import { searchBooks } from "../src/services/bookCatalogue.js";
import { createTestAuthor, createTestWork } from "./fixtures.js";

const unreachable = async () => null;
const offline: BookSources = {
    bnf: { byId: unreachable, byIsbn: unreachable },
    google_books: { byId: unreachable, byIsbn: unreachable },
    open_library: { byId: unreachable, byIsbn: unreachable },
};

describe("local catalogue search", () => {
    it("ignores accents and case on both sides", async () => {
        const tag = randomUUID();
        const { workId } = await createTestWork();
        await prisma.work.update({
            where: { id: workId },
            data: { title: `Qui meurt à Noël ${tag}` },
        });

        const plain = await searchBooks(prisma, offline, `NOEL ${tag}`);
        const accented = await searchBooks(
            prisma,
            offline,
            `meurt a noël ${tag}`,
        );

        expect(plain.map((entry) => entry.work_id)).toContain(workId);
        expect(accented.map((entry) => entry.work_id)).toContain(workId);
    });

    it("finds every typed word, in any order, in the title or the authors", async () => {
        const tag = randomUUID().slice(0, 8);
        const { workId } = await createTestWork();
        await prisma.work.update({
            where: { id: workId },
            data: { title: `Toutes les fêtes de Noël ${tag} par un meurtre` },
        });
        const authorId = await createTestAuthor({
            name: `Benjamin Stevenson ${tag}`,
        });
        await prisma.workAuthor.create({
            data: { work_id: workId, author_id: authorId },
        });

        const found = async (query: string) =>
            (await searchBooks(prisma, offline, query)).map(
                (entry) => entry.work_id,
            );

        expect(await found(`meurtre noël ${tag}`)).toContain(workId);
        expect(await found(`${tag} stevenson fêtes`)).toContain(workId);
        expect(await found(`noël ${tag} poison`)).not.toContain(workId);
    });
});
