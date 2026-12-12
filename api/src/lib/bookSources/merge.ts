import {
    bestTitle,
    cleanDescription,
    earliestYear,
    normalizeText,
} from "./normalize.js";
import type {
    BookCandidate,
    CandidateAuthor,
    ExternalSource,
} from "./types.js";

// When sources disagree: BnF (legal deposit) first, then Open Library (open data),
// Google Books last since its terms restrict storing its data.
export const SOURCE_PRIORITY: ExternalSource[] = [
    "bnf",
    "open_library",
    "google_books",
];

// Google has the publishers' covers as light thumbnails. BnF scans are right but
// full-size (often several hundred KB). Open Library comes last: many of its
// "covers" are library scans of the title page.
const COVER_PRIORITY: ExternalSource[] = [
    "google_books",
    "bnf",
    "open_library",
];

const byOrder =
    (order: ExternalSource[]) => (a: BookCandidate, b: BookCandidate) =>
        order.indexOf(a.source) - order.indexOf(b.source);

export const byPriority = byOrder(SOURCE_PRIORITY);

// BnF has the reliable names and years, Open Library the ids: combine them per person.
function mergeAuthors(sorted: BookCandidate[]): CandidateAuthor[] {
    const everyone = sorted.flatMap((candidate) => candidate.authors);
    const authors =
        sorted.find((candidate) => candidate.authors.length)?.authors ?? [];
    return authors.map((author) => {
        const twins = everyone.filter(
            (other) => normalizeText(other.name) === normalizeText(author.name),
        );
        return {
            name: author.name,
            bnf_ark: twins.find((twin) => twin.bnf_ark)?.bnf_ark ?? null,
            ol_key: twins.find((twin) => twin.ol_key)?.ol_key ?? null,
            birth_year:
                twins.find((twin) => twin.birth_year)?.birth_year ?? null,
            death_year:
                twins.find((twin) => twin.death_year)?.death_year ?? null,
        };
    });
}

// One edition seen by several sources. `identity` keeps its source/source_id
// (what gets stored as the row's origin); every other field takes the first
// non-null value in priority order, except subjects (all kept) and the first
// publication year (the earliest one seen).
export type MergedCandidate = BookCandidate & {
    // The summary may come from another source than the row's identity.
    description_source: ExternalSource | null;
};

export function mergeCandidates(
    identity: BookCandidate,
    found: BookCandidate[],
): MergedCandidate {
    // Cleaned first, so a note that is only a prefix leaves room for another source.
    const sorted = found
        .map((candidate) => ({
            ...candidate,
            description: cleanDescription(candidate.description),
        }))
        .sort(byPriority);
    const described = sorted.find((candidate) => candidate.description);
    const first = <K extends keyof BookCandidate>(key: K): BookCandidate[K] =>
        sorted
            .map((candidate) => candidate[key])
            .find((value) => value !== null) ?? identity[key];

    return {
        source: identity.source,
        source_id: identity.source_id,
        isbn13: first("isbn13"),
        title: bestTitle([...sorted, identity].map((c) => c.title)),
        subtitle: first("subtitle"),
        authors: mergeAuthors(sorted),
        publisher: first("publisher"),
        collection: first("collection"),
        format: first("format"),
        page_count: first("page_count"),
        language: first("language"),
        published_year: first("published_year"),
        cover_url:
            [...sorted]
                .sort(byOrder(COVER_PRIORITY))
                .find((candidate) => candidate.cover_url)?.cover_url ?? null,
        description: described?.description ?? null,
        description_source: described?.source ?? null,
        subjects: sorted.flatMap((candidate) => candidate.subjects),
        ol_work_key: first("ol_work_key"),
        first_published_year: earliestYear(
            ...sorted.flatMap((candidate) => [
                candidate.first_published_year,
                candidate.published_year,
            ]),
        ),
    };
}
