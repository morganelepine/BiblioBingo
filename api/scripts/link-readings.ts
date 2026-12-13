// Step 5 of the catalogue: links the books typed before it (grid cells, ideas
// pinned on cells, library books, favourites, theme recommendations) to
// catalogue editions. See linkReadings for the matching rules.
//
//   npm run link-readings -- --confirm-host=<host of DATABASE_URL> [--dry-run] [--limit=N] [--user=<e-mail>]
//
// --dry-run searches and reports each decision without writing anything.
// --limit=N handles the first N books only (title + author), for a sample.
// --user=<e-mail> handles that account's books only, for a trial run.
// Resumable: linked rows are skipped on the next run.

import { confirmedHost, dryRun, option } from "./cli.js";

const host = confirmedHost();
const limit = option("limit") ? Number(option("limit")) : undefined;

// Imported once the target is confirmed: src/env.ts validates on import.
const { prisma } = await import("../src/db/prisma.js");
const { bookSources } = await import("../src/lib/bookSources/index.js");
const { linkReadings } = await import("./linkReadings/link.js");

try {
    const email = option("user");
    const user = email
        ? await prisma.user.findUnique({
              where: { email },
              select: { id: true },
          })
        : null;
    if (email && !user) throw new Error("No account with this e-mail");
    const counts = await linkReadings(prisma, bookSources, {
        dryRun,
        limit,
        userId: user?.id,
        // Each book costs up to ~8 source calls: stay well under their quotas.
        pauseMs: 1500,
    });
    console.log(
        `${counts.matched} matched (${counts.rows} row(s)), ${counts.unmatched} left as typed ` +
            `on ${host}${dryRun ? " (dry run: nothing written)" : ""}`,
    );
} finally {
    await prisma.$disconnect();
}
