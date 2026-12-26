import type { Prisma } from "../../src/generated/prisma/client.js";

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

const GRID = {
    title: "De A à Z",
    kind: "thematic",
    grid_size: LETTERS.length,
    valid_from: new Date("2027-01-01"),
    valid_until: new Date("2027-12-31"),
} as const;

const themeLabel = (letter: string) =>
    `Un livre dont le nom de l'auteur·ice commence par la lettre ${letter}`;

// Creates the missing letter themes, then the grid unless it exists already.
// Position = rank in the alphabet: the app draws each cell's letter from it.
export async function createAlphabetGrid(tx: Prisma.TransactionClient) {
    const labels = LETTERS.map(themeLabel);
    const where = { category: "author", label: { in: labels } } as const;
    const known = await tx.theme.findMany({ where, select: { label: true } });
    const knownLabels = new Set(known.map((theme) => theme.label));
    const { count: themesCreated } = await tx.theme.createMany({
        data: labels
            .filter((label) => !knownLabels.has(label))
            .map((label) => ({ label, category: "author" as const })),
    });

    // Not on valid_from: an admin may have opened the grid earlier.
    const { valid_from: _start, ...identity } = GRID;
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
            ...GRID,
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
