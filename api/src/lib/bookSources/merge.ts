import {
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

// BnF scans are full-size (often several hundred KB): thumbnails first for lists.
const COVER_PRIORITY: ExternalSource[] = ["open_library", "google_books", "bnf"];

export function byPriority(a: BookCandidate, b: BookCandidate): number {
    return (
        SOURCE_PRIORITY.indexOf(a.source) - SOURCE_PRIORITY.indexOf(b.source)
    );
}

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
    const sorted = [...found].sort(byPriority);
    const first = <K extends keyof BookCandidate>(key: K): BookCandidate[K] =>
        sorted
            .map((candidate) => candidate[key])
            .find((value) => value !== null) ?? identity[key];

    return {
        source: identity.source,
        source_id: identity.source_id,
        isbn13: first("isbn13"),
        title: first("title"),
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
                .sort(
                    (a, b) =>
                        COVER_PRIORITY.indexOf(a.source) -
                        COVER_PRIORITY.indexOf(b.source),
                )
                .find((candidate) => candidate.cover_url)?.cover_url ??
            identity.cover_url,
        description: cleanDescription(first("description")),
        description_source:
            sorted.find((candidate) => candidate.description !== null)?.source ??
            null,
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
