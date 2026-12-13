import type { Prisma } from "../../src/generated/prisma/client.js";
import { nameKey, samePerson } from "../../src/lib/bookSources/normalize.js";

type Tx = Prisma.TransactionClient;

const authorSelect = {
    id: true,
    name: true,
    bio: true,
    photo_url: true,
    birth_year: true,
    death_year: true,
    bnf_ark: true,
    ol_key: true,
    wikidata_id: true,
    created_at: true,
    _count: { select: { works: true } },
} as const satisfies Prisma.AuthorSelect;

type AuthorRow = Prisma.AuthorGetPayload<{ select: typeof authorSelect }>;

const label = (author: AuthorRow) =>
    `"${author.name}" (${author.bnf_ark ?? author.ol_key ?? "no id"})`;

// The row the most sources agree on: BnF id, then Open Library id, then the
// most works, then the oldest.
function keeperFirst(a: AuthorRow, b: AuthorRow) {
    return (
        Number(!!b.bnf_ark) - Number(!!a.bnf_ark) ||
        Number(!!b.ol_key) - Number(!!a.ol_key) ||
        b._count.works - a._count.works ||
        a.created_at.getTime() - b.created_at.getTime()
    );
}

/**
 * Moves the other's works to the keeper, fills its gaps, deletes the other.
 * Returns the keeper as it now is.
 */
async function mergeAuthor(tx: Tx, keeper: AuthorRow, other: AuthorRow) {
    await tx.workAuthor.deleteMany({
        where: {
            author_id: other.id,
            work: { authors: { some: { author_id: keeper.id } } },
        },
    });
    await tx.workAuthor.updateMany({
        where: { author_id: other.id },
        data: { author_id: keeper.id },
    });
    await tx.author.delete({ where: { id: other.id } });
    return tx.author.update({
        where: { id: keeper.id },
        select: authorSelect,
        data: {
            bio: keeper.bio ?? other.bio,
            photo_url: keeper.photo_url ?? other.photo_url,
            birth_year: keeper.birth_year ?? other.birth_year,
            death_year: keeper.death_year ?? other.death_year,
            // Unique: free once the other row is gone.
            bnf_ark: keeper.bnf_ark ?? other.bnf_ark,
            ol_key: keeper.ol_key ?? other.ol_key,
            wikidata_id: keeper.wikidata_id ?? other.wikidata_id,
        },
    });
}

/**
 * Merges the authors import used to split: same name but for case, accents,
 * spaces and punctuation, and nothing telling them apart. Rows that can't be
 * the keeper's person are left alone and reported.
 */
export async function mergeDuplicateAuthors(
    tx: Tx,
    log: (line: string) => void = console.log,
) {
    const authors = await tx.author.findMany({ select: authorSelect });
    const groups = new Map<string, AuthorRow[]>();
    for (const author of authors) {
        const key = nameKey(author.name);
        if (!key) continue;
        const group = groups.get(key);
        if (group) group.push(author);
        else groups.set(key, [author]);
    }
    let merged = 0;
    for (const group of groups.values()) {
        if (group.length < 2) continue;
        group.sort(keeperFirst);
        let keeper = group[0]!;
        for (const other of group.slice(1)) {
            if (!samePerson(keeper, other)) {
                log(`kept apart: ${label(other)} ≠ ${label(keeper)}`);
                continue;
            }
            log(`merge: ${label(other)} → ${label(keeper)}`);
            keeper = await mergeAuthor(tx, keeper, other);
            merged += 1;
        }
    }
    return merged;
}

/** A pair no rule can tell is one person ("Joanne Rowling" is "J. K. Rowling"). */
export async function mergeNamedAuthors(
    tx: Tx,
    from: string,
    into: string,
    log: (line: string) => void = console.log,
) {
    const byName = (name: string) =>
        tx.author.findMany({
            where: { name: { equals: name, mode: "insensitive" } },
            select: authorSelect,
        });
    const [others, keepers] = await Promise.all([byName(from), byName(into)]);
    if (others.length !== 1 || keepers.length !== 1) {
        throw new Error(
            `Expected one author named "${from}" and one named "${into}", ` +
                `found ${others.length} and ${keepers.length}`,
        );
    }
    const [other, keeper] = [others[0]!, keepers[0]!];
    if (other.bnf_ark && keeper.bnf_ark && other.bnf_ark !== keeper.bnf_ark) {
        throw new Error("Both have a BnF id: two people for the BnF");
    }
    log(`merge: ${label(other)} → ${label(keeper)}`);
    await mergeAuthor(tx, keeper, other);
}
