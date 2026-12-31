import type { Prisma } from "../../src/generated/prisma/client.js";
import { confirmedHost } from "../cli.js";

type CreateGrid = (
    tx: Prisma.TransactionClient,
) => Promise<{ themesCreated: number; gridCreated: boolean }>;

export async function runGridCreation(createGrid: CreateGrid) {
    const host = confirmedHost();
    // Imported once the target is confirmed: src/env.ts validates on import.
    const { prisma } = await import("../../src/db/prisma.js");
    try {
        const { themesCreated, gridCreated } = await prisma.$transaction(
            createGrid,
            { timeout: 30_000 },
        );
        console.log(
            `${themesCreated} theme(s) created, grid ${gridCreated ? "created" : "already there"} on ${host}`,
        );
    } finally {
        await prisma.$disconnect();
    }
}
