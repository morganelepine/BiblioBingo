// One-off: merges the authors imports split before names were compared
// without spaces and punctuation, and before Open Library duplicates were
// recognised. See mergeDuplicateAuthors for the rules.
//
//   npm run merge-authors -- --confirm-host=<host of DATABASE_URL> [--merge="<name>" --into="<name>"] [--dry-run]
//
// --merge/--into also merges one pair no rule can match ("Joanne Rowling",
// the BnF's form, into "J. K. Rowling"), after the automatic merges.
// --dry-run does it all in one transaction, reports, then rolls back.

import { confirmedHost, dryRun, option } from "./cli.js";

const host = confirmedHost();
const from = option("merge");
const into = option("into");
if (!from !== !into) {
    console.error("--merge and --into go together");
    process.exit(1);
}

// Imported once the target is confirmed: src/env.ts validates on import.
const { prisma } = await import("../src/db/prisma.js");
const { mergeDuplicateAuthors, mergeNamedAuthors } =
    await import("./mergeAuthors/merge.js");

class DryRun extends Error {}

try {
    await prisma.$transaction(
        async (tx) => {
            let merged = await mergeDuplicateAuthors(tx);
            if (from && into) {
                await mergeNamedAuthors(tx, from, into);
                merged += 1;
            }
            console.log(`${merged} author(s) merged on ${host}`);
            if (dryRun) throw new DryRun();
        },
        { timeout: 120_000, maxWait: 30_000 },
    );
    console.log("Committed.");
} catch (error) {
    if (!(error instanceof DryRun)) throw error;
    console.log("Dry run: rolled back.");
} finally {
    await prisma.$disconnect();
}
