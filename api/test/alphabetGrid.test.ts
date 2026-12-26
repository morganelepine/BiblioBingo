import { expect, it } from "vitest";
import { createAlphabetGrid } from "../scripts/alphabetGrid/create.js";
import { prisma } from "../src/db/prisma.js";

class Rollback extends Error {}

it("creates the alphabet grid in order, once", async () => {
    // Fixed labels, not tracked by the fixtures: rolled back instead.
    const run = prisma.$transaction(
        async (tx) => {
            const first = await createAlphabetGrid(tx);
            expect(first).toMatchObject({
                themesCreated: 26,
                gridCreated: true,
            });

            const cells = await tx.bingoTemplateCell.findMany({
                where: { template_id: first.templateId },
                orderBy: { position: "asc" },
                select: { position: true, theme: { select: { label: true } } },
            });
            expect(cells.map((cell) => cell.position)).toEqual(
                Array.from({ length: 26 }, (_, i) => i),
            );
            expect(cells.map((cell) => cell.theme.label.at(-1)).join("")).toBe(
                "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
            );
            expect(cells[0]!.theme.label).toBe(
                "Un livre dont le nom de l'auteur·ice commence par la lettre A",
            );

            expect(await createAlphabetGrid(tx)).toEqual({
                themesCreated: 0,
                gridCreated: false,
                templateId: first.templateId,
            });
            throw new Rollback();
        },
        { timeout: 30_000 },
    );
    await expect(run).rejects.toThrow(Rollback);
});
