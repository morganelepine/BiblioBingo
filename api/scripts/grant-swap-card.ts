// Gives every account the "swap" (Bonne pioche) cards it would have by now, had
// the card always existed: the starting one, and those of the book milestones.
// Safe to run again: an account never gets the same one twice.
//
//   npm run grant-swap-card -- --confirm-host=<host of DATABASE_URL> [--dry-run]

import { confirmedHost, dryRun } from "./cli.js";

const host = confirmedHost();

// Imported once the target is confirmed: src/env.ts validates on import.
const { prisma } = await import("../src/db/prisma.js");
const { grantSwapCards } = await import("./swapCard/grant.js");

try {
    const { starting, milestones } = await grantSwapCards(prisma, dryRun);
    console.log(
        `${starting} starting and ${milestones} milestone card(s) ${dryRun ? "to grant" : "granted"} on ${host}`,
    );
} finally {
    await prisma.$disconnect();
}
