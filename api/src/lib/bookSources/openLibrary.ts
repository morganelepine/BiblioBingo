import type { BookFormat } from "../../generated/prisma/client.js";
import { firstIsbn13 } from "../isbn.js";
import { fetchJson } from "./http.js";
import { earliestYear, languageCode, parseYear } from "./normalize.js";
import type {
    BookCandidate,
    BookSourceAdapter,
    CandidateAuthor,
    SearchHit,
} from "./types.js";

const SOURCE = "open_library";
const BASE = "https://openlibrary.org";

type KeyRef = { key: string };

type OlEdition = {
    key: string;
    title: string;
    subtitle?: string;
    authors?: KeyRef[];
    publishers?: string[];
    publish_date?: string;
    number_of_pages?: number;
    covers?: number[];
    languages?: KeyRef[];
    isbn_13?: string[];
    isbn_10?: string[];
    works?: KeyRef[];
    physical_format?: string;
    series?: string[];
};

type OlWork = {
    description?: string | { value: string };
    subjects?: string[];
    first_publish_date?: string;
    authors?: { author: KeyRef }[];
};

type OlAuthor = { name: string; birth_date?: string; death_date?: string };

type OlSearch = {
    docs: {
        key: string;
        title: string;
        author_name?: string[];
        first_publish_year?: number;
        edition_count?: number;
        editions?: {
            docs: {
                key: string;
                title?: string;
                cover_i?: number;
                isbn?: string[];
            }[];
        };
    }[];
};

// "/works/OL10263W" → "OL10263W"
const shortKey = (key: string) => key.split("/").pop()!;
const COVERS_BASE = "https://covers.openlibrary.org/";
const coverUrl = (id: number) => `${COVERS_BASE}b/id/${id}-M.jpg`;

// Often a library scan of the title page rather than the cover.
export const isOpenLibraryCover = (url: string | null) =>
    url?.startsWith(COVERS_BASE) ?? false;

function formatOf(physical: string | undefined): BookFormat | null {
    const value = physical?.toLowerCase() ?? "";
    if (value.includes("mass market") || value.includes("poche"))
        return "pocket";
    if (value.includes("paperback") || value.includes("broché"))
        return "paperback";
    if (value.includes("hardcover") || value.includes("relié"))
        return "hardcover";
    if (value.includes("ebook") || value.includes("e-book")) return "ebook";
    if (value.includes("audio")) return "audiobook";
    return null;
}

async function authorOf(key: string): Promise<CandidateAuthor | null> {
    const author = await fetchJson<OlAuthor>(SOURCE, `${BASE}${key}.json`);
    if (!author) return null;
    return {
        name: author.name,
        bnf_ark: null,
        ol_key: shortKey(key),
        birth_year: parseYear(author.birth_date),
        death_year: parseYear(author.death_date),
    };
}

// The work record's first_publish_date is hand-typed and sometimes wrong
// (Le Petit Prince: 1971); the search index computes it from all editions (1943).
async function indexedFirstYear(workKey: string): Promise<number | null> {
    const params = new URLSearchParams({
        q: `key:${workKey}`,
        fields: "first_publish_year",
    });
    const result = await fetchJson<OlSearch>(
        SOURCE,
        `${BASE}/search.json?${params}`,
    ).catch(() => null);
    return result?.docs[0]?.first_publish_year ?? null;
}

// Editions often lack authors and descriptions: those live on the work.
async function toCandidate(edition: OlEdition): Promise<BookCandidate> {
    const workKey = edition.works?.[0]?.key;
    const authorsOf = async (keys: string[]) =>
        (await Promise.all(keys.map(authorOf))).filter(
            (author): author is CandidateAuthor => author !== null,
        );
    // When the edition names its authors, fetch them alongside the work.
    const editionAuthorKeys = edition.authors?.map((ref) => ref.key);
    const [work, firstYear, editionAuthors] = await Promise.all([
        workKey ? fetchJson<OlWork>(SOURCE, `${BASE}${workKey}.json`) : null,
        workKey ? indexedFirstYear(workKey) : null,
        editionAuthorKeys ? authorsOf(editionAuthorKeys) : null,
    ]);
    const authors =
        editionAuthors ??
        (await authorsOf(work?.authors?.map((ref) => ref.author.key) ?? []));
    const isbn = firstIsbn13([
        ...(edition.isbn_13 ?? []),
        ...(edition.isbn_10 ?? []),
    ]);
    const description =
        typeof work?.description === "string"
            ? work.description
            : (work?.description?.value ?? null);

    return {
        source: "open_library",
        source_id: shortKey(edition.key),
        isbn13: isbn,
        title: edition.title,
        subtitle: edition.subtitle ?? null,
        authors,
        publisher: edition.publishers?.[0] ?? null,
        collection: edition.series?.[0] ?? null,
        format: formatOf(edition.physical_format),
        page_count: edition.number_of_pages ?? null,
        language: languageCode(edition.languages?.[0]?.key),
        published_year: parseYear(edition.publish_date),
        cover_url: edition.covers?.[0] ? coverUrl(edition.covers[0]) : null,
        description,
        subjects: (work?.subjects ?? []).map((label) => ({
            label,
            source: "open_library" as const,
        })),
        ol_work_key: workKey ? shortKey(workKey) : null,
        first_published_year: earliestYear(
            firstYear,
            parseYear(work?.first_publish_date),
        ),
    };
}

async function fetchEdition(path: string): Promise<BookCandidate | null> {
    const edition = await fetchJson<OlEdition>(SOURCE, `${BASE}${path}.json`);
    return edition ? toCandidate(edition) : null;
}

// Returns works; `lang=fr` makes each work's best edition a French one when there is.
async function search(query: string): Promise<SearchHit[]> {
    const params = new URLSearchParams({
        q: query,
        lang: "fr",
        limit: "10",
        fields: "key,title,author_name,first_publish_year,edition_count,editions,editions.key,editions.title,editions.cover_i,editions.isbn",
    });
    const result = await fetchJson<OlSearch>(
        SOURCE,
        `${BASE}/search.json?${params}`,
    );
    return (result?.docs ?? []).flatMap((doc) => {
        const edition = doc.editions?.docs[0];
        if (!edition) return [];
        return [
            {
                source: "open_library" as const,
                source_id: shortKey(edition.key),
                isbn13: firstIsbn13(edition.isbn ?? []),
                title: edition.title ?? doc.title,
                authors: doc.author_name ?? [],
                cover_url: edition.cover_i ? coverUrl(edition.cover_i) : null,
                first_published_year: doc.first_publish_year ?? null,
                edition_count: doc.edition_count ?? null,
                ol_work_key: shortKey(doc.key),
            },
        ];
    });
}

export const openLibrary: BookSourceAdapter = {
    byId: (id) => fetchEdition(`/books/${id}`),
    byIsbn: (isbn13) => fetchEdition(`/isbn/${isbn13}`),
    search,
};
