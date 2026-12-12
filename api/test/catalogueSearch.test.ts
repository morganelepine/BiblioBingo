import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { BookSources } from "../src/lib/bookSources/types.js";
import { prisma } from "../src/db/prisma.js";
import { searchBooks } from "../src/services/bookCatalogue.js";
import { createTestWork } from "./fixtures.js";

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
});
