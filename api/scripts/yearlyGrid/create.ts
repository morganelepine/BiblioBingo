import type { Prisma } from "../../src/generated/prisma/client.js";

const YEAR = {
    kind: "thematic",
    valid_from: new Date("2027-01-01"),
    valid_until: new Date("2027-12-31"),
} as const;

// Creates the missing "author" themes, then a grid of them in the order given,
// unless it exists already.
export async function createYearlyAuthorGrid(
    tx: Prisma.TransactionClient,
    title: string,
    labels: string[],
) {
    const where = { category: "author", label: { in: labels } } as const;
    const known = await tx.theme.findMany({ where, select: { label: true } });
    const knownLabels = new Set(known.map((theme) => theme.label));
    const { count: themesCreated } = await tx.theme.createMany({
        data: labels
            .filter((label) => !knownLabels.has(label))
            .map((label) => ({ label, category: "author" as const })),
    });

    const grid = { ...YEAR, title, grid_size: labels.length };
    // Not on valid_from: an admin may have opened the grid earlier.
    const { valid_from: _start, ...identity } = grid;
    const existing = await tx.bingoTemplate.findFirst({
        where: identity,
        select: { id: true },
    });
    if (existing) {
        return { themesCreated, gridCreated: false, templateId: existing.id };
    }

    const themes = await tx.theme.findMany({
        where,
        select: { id: true, label: true },
    });
    const idByLabel = new Map(themes.map((theme) => [theme.label, theme.id]));
    const template = await tx.bingoTemplate.create({
        data: {
            ...grid,
            cells: {
                create: labels.map((label, position) => ({
                    position,
                    theme_id: idByLabel.get(label)!,
                })),
            },
        },
        select: { id: true },
    });
    return { themesCreated, gridCreated: true, templateId: template.id };
}
