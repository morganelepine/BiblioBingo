// Creates the "De A à Z" thematic grid and its 26 letter themes.
// Safe to run again: what already exists is left as it is.
//
//   npm run create-alphabet-grid -- --confirm-host=<host of DATABASE_URL>

import { confirmedHost } from "./cli.js";

const host = confirmedHost();

// Imported once the target is confirmed: src/env.ts validates on import.
const { prisma } = await import("../src/db/prisma.js");
const { createAlphabetGrid } = await import("./alphabetGrid/create.js");

try {
    const { themesCreated, gridCreated } = await prisma.$transaction(
        (tx) => createAlphabetGrid(tx),
        { timeout: 30_000 },
    );
    console.log(
        `${themesCreated} theme(s) created, grid ${gridCreated ? "created" : "already there"} on ${host}`,
    );
} finally {
    await prisma.$disconnect();
}
