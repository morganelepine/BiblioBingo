import type { Prisma } from "../generated/prisma/client.js";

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
