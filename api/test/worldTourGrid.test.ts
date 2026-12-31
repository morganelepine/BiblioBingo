import { expect, it } from "vitest";
import { createWorldTourGrid, ORIGINS } from "../scripts/worldTourGrid/create.js";
import { prisma } from "../src/db/prisma.js";

class Rollback extends Error {}

it("creates the world tour grid with one country per cell, once", async () => {
    // Fixed labels, not tracked by the fixtures: rolled back instead.
    const run = prisma.$transaction(
        async (tx) => {
            const first = await createWorldTourGrid(tx);
            expect(first).toMatchObject({
                themesCreated: ORIGINS.length,
                gridCreated: true,
            });

            const cells = await tx.bingoTemplateCell.findMany({
                where: { template_id: first.templateId },
                select: { theme_id: true },
            });
            expect(new Set(cells.map((cell) => cell.theme_id)).size).toBe(24);

            expect(await createWorldTourGrid(tx)).toEqual({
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
