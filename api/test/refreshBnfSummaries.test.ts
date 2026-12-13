import { describe, expect, it } from "vitest";
import { refreshBnfSummaries } from "../scripts/refreshBnfSummaries/refresh.js";
import { prisma } from "../src/db/prisma.js";
import type { BookCandidate } from "../src/lib/bookSources/types.js";
import { createTestWork } from "./fixtures.js";

const CLEAN = "Une académie de billard. Chacun choisit.";

// Answers by ark only: the work's BnF edition must be the one asked.
const bnf = {
    byId: async (ark: string) =>
        ark === "ark:/12148/test"
            ? ({ description: CLEAN } as BookCandidate)
            : null,
    byIsbn: async () => null,
};

async function bnfWork(description: string) {
    const { workId, bookIds } = await createTestWork();
    await prisma.work.update({
        where: { id: workId },
        data: { description, description_source: "bnf" },
    });
    await prisma.book.update({
        where: { id: bookIds[0]! },
        data: { source: "bnf", source_id: "ark:/12148/test" },
    });
    return workId;
}

const descriptionOf = async (id: string) =>
    (await prisma.work.findUniqueOrThrow({ where: { id } })).description;

describe("refreshBnfSummaries", () => {
    it("stores the notice again through today's cleanup", async () => {
        const workId = await bnfWork(
            "Une académie de\n\nbillard.Chacun choisit.",
        );

        await refreshBnfSummaries(prisma, bnf, { dryRun: true, log: () => {} });
        expect(await descriptionOf(workId)).toBe(
            "Une académie de\n\nbillard.Chacun choisit.",
        );

        const counts = await refreshBnfSummaries(prisma, bnf, {
            dryRun: false,
            log: () => {},
        });
        expect(await descriptionOf(workId)).toBe(CLEAN);
        expect(counts.updated).toBeGreaterThanOrEqual(1);
    });

    it("leaves the summaries from other sources alone", async () => {
        const { workId } = await createTestWork();

        await refreshBnfSummaries(prisma, bnf, {
            dryRun: false,
            log: () => {},
        });

        expect(await descriptionOf(workId)).toBe("Résumé");
    });

    it("tries a notice twice, then goes on without it", async () => {
        const workId = await bnfWork("Ancien résumé");
        let calls = 0;
        const timingOut = {
            byId: async () => {
                calls += 1;
                throw new Error("The operation was aborted due to timeout");
            },
            byIsbn: async () => null,
        };

        const counts = await refreshBnfSummaries(prisma, timingOut, {
            dryRun: false,
            log: () => {},
        });

        expect(await descriptionOf(workId)).toBe("Ancien résumé");
        expect(counts.failed).toBe(calls / 2);
        expect(counts.failed).toBeGreaterThanOrEqual(1);
    });
});
