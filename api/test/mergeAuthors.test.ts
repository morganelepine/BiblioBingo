import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
    mergeDuplicateAuthors,
    mergeNamedAuthors,
} from "../scripts/mergeAuthors/merge.js";
import { prisma } from "../src/db/prisma.js";
import { createTestAuthor, createTestWork } from "./fixtures.js";

async function authorWithWork(data: Parameters<typeof createTestAuthor>[0]) {
    const authorId = await createTestAuthor(data);
    const { workId } = await createTestWork();
    await prisma.workAuthor.create({
        data: { work_id: workId, author_id: authorId },
    });
    return authorId;
}

const worksOf = (authorId: string) =>
    prisma.workAuthor.count({ where: { author_id: authorId } });

describe("merging authors", () => {
    it("merges spellings and Open Library duplicates, then a named pair", async () => {
        const tag = randomUUID();
        const kept = await authorWithWork({
            name: `J. K. Rowling ${tag}`,
            ol_key: `OL1${tag}A`,
            birth_year: 1965,
        });
        const spelled = await authorWithWork({ name: `J.K. Rowling ${tag}` });
        const duplicate = await authorWithWork({
            name: `J. K. Rowling ${tag}`,
            ol_key: `OL2${tag}A`,
        });
        const civil = await authorWithWork({
            name: `Joanne Rowling ${tag}`,
            bnf_ark: `ark:/${tag}`,
        });

        await prisma.$transaction(async (tx) => {
            await mergeDuplicateAuthors(tx, () => {});
            await mergeNamedAuthors(
                tx,
                `Joanne Rowling ${tag}`,
                `J. K. Rowling ${tag}`,
                () => {},
            );
        });

        expect(
            await prisma.author.count({
                where: { id: { in: [spelled, duplicate, civil] } },
            }),
        ).toBe(0);
        expect(await worksOf(kept)).toBe(4);
        expect(
            await prisma.author.findUniqueOrThrow({ where: { id: kept } }),
        ).toMatchObject({
            name: `J. K. Rowling ${tag}`,
            ol_key: `OL1${tag}A`,
            bnf_ark: `ark:/${tag}`,
            birth_year: 1965,
        });
    });

    it("keeps homonyms with two BnF ids apart", async () => {
        const tag = randomUUID();
        const name = `Alexandre Dumas ${tag}`;
        const father = await authorWithWork({ name, bnf_ark: `ark:/1${tag}` });
        const son = await authorWithWork({ name, bnf_ark: `ark:/2${tag}` });

        await prisma.$transaction((tx) => mergeDuplicateAuthors(tx, () => {}));

        expect(
            await prisma.author.count({ where: { id: { in: [father, son] } } }),
        ).toBe(2);
    });
});
