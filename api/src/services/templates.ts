import type { Prisma } from "../generated/prisma/client.js";

// Every main grid starts at this size: at sign-up, in guest mode, and again
// each year when the constant edition is renewed. Users enlarge it themselves.
export const STARTING_GRID_SIZE = 12;

// Reserved for the alphabet grid: each letter is drawn from its position.
export const ALPHABET_GRID_SIZE = 26;

// The constant edition in force today for a grid size: several editions coexist
// (past, current, upcoming), so the date filter matters.
export function currentConstantEdition(gridSize: number, today = new Date()) {
    return {
        where: {
            kind: "constant",
            grid_size: gridSize,
            archived_at: null,
            valid_from: { lte: today },
            valid_until: { gte: today },
        },
        orderBy: { valid_from: "desc" },
    } satisfies Prisma.BingoTemplateFindFirstArgs;
}
