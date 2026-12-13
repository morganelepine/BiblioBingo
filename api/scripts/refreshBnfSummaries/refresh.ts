import { setTimeout as sleep } from "node:timers/promises";
import type { Db } from "../../src/db/prisma.js";
import { cleanDescription } from "../../src/lib/bookSources/normalize.js";
import type { BookSourceAdapter } from "../../src/lib/bookSources/types.js";

// The BnF is slow at times: one more try, then the work is left for the next run.
async function twice<T>(read: () => Promise<T>, pauseMs: number) {
    try {
        return await read();
    } catch {
        await sleep(pauseMs);
        return read();
    }
}

export type RefreshOptions = {
    dryRun: boolean;
    /** Between two notices, to stay polite with the BnF. */
    pauseMs?: number;
    log?: (line: string) => void;
};

/**
 * Re-reads the BnF notice behind every summary taken from it, and stores it
 * again through today's cleanup (cleanBnfSummary, then cleanDescription as on
 * import). The text stored before can't be repaired by itself: the notice's
 * line marks are gone from it.
 */
export async function refreshBnfSummaries(
    db: Db,
    bnf: Pick<BookSourceAdapter, "byId" | "byIsbn">,
    options: RefreshOptions,
) {
    const log = options.log ?? console.log;
    const works = await db.work.findMany({
        where: { description_source: "bnf" },
        select: {
            id: true,
            title: true,
            description: true,
            editions: {
                where: { OR: [{ source: "bnf" }, { isbn13: { not: null } }] },
                orderBy: { source: "asc" },
                select: { source: true, source_id: true, isbn13: true },
            },
        },
    });
    const counts = { updated: 0, unchanged: 0, missing: 0, failed: 0 };

    for (const [index, work] of works.entries()) {
        // The BnF edition's own notice first, else an edition's ISBN (the
        // BnF's first: editions are sorted by source).
        const own = work.editions.find(
            (edition) => edition.source === "bnf" && edition.source_id,
        );
        const isbn = work.editions.find((edition) => edition.isbn13)?.isbn13;
        const read = own
            ? () => bnf.byId(own.source_id!)
            : isbn
              ? () => bnf.byIsbn(isbn)
              : async () => null;
        // undefined: the BnF didn't answer; null: no notice.
        const notice = await twice(read, options.pauseMs ?? 0).catch(
            (error: Error) => {
                log(`failed    "${work.title}": ${error.message}`);
                return undefined;
            },
        );
        const description = cleanDescription(notice?.description ?? null);

        if (notice === undefined) {
            counts.failed += 1;
        } else if (!description) {
            counts.missing += 1;
            log(`missing   "${work.title}"`);
        } else if (description === work.description) {
            counts.unchanged += 1;
        } else {
            counts.updated += 1;
            log(`updated   "${work.title}"`);
            if (!options.dryRun) {
                await db.work.update({
                    where: { id: work.id },
                    data: { description },
                });
            }
        }
        if (options.pauseMs && index < works.length - 1) {
            await sleep(options.pauseMs);
        }
    }
    return counts;
}
