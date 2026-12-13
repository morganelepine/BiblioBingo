// One-off: re-reads from the BnF the summaries stored before its line marks
// were understood (wraps inside a sentence turned into paragraphs).
//
//   npm run refresh-bnf-summaries -- --confirm-host=<host of DATABASE_URL> [--dry-run]
//
// --dry-run reads the notices and reports, without writing anything.

import { confirmedHost, dryRun } from "./cli.js";

const host = confirmedHost();

// Imported once the target is confirmed: src/env.ts validates on import.
const { prisma } = await import("../src/db/prisma.js");
const { bnf } = await import("../src/lib/bookSources/bnf.js");
const { refreshBnfSummaries } =
    await import("./refreshBnfSummaries/refresh.js");

try {
    const counts = await refreshBnfSummaries(prisma, bnf, {
        dryRun,
        pauseMs: 500,
    });
    console.log(
        `${counts.updated} updated, ${counts.unchanged} unchanged, ` +
            `${counts.missing} without a notice, ${counts.failed} failed on ${host}` +
            (dryRun ? " (dry run: nothing written)" : ""),
    );
} finally {
    await prisma.$disconnect();
}
