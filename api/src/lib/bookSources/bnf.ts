import { XMLParser } from "fast-xml-parser";
import { toIsbn13 } from "../isbn.js";
import { fetchText } from "./http.js";
import { languageCode, parseYear } from "./normalize.js";
import type {
    BookCandidate,
    BookSourceAdapter,
    CandidateAuthor,
} from "./types.js";

const SOURCE = "bnf";
const BASE = "https://catalogue.bnf.fr/api/SRU";

type DublinCore = Partial<
    Record<
        | "identifier"
        | "title"
        | "creator"
        | "publisher"
        | "date"
        | "format"
        | "language"
        | "subject",
        string[]
    >
>;

const DC_FIELDS = new Set([
    "identifier",
    "title",
    "creator",
    "publisher",
    "date",
    "format",
    "language",
    "subject",
    "record",
]);

const parser = new XMLParser({
    removeNSPrefix: true,
    isArray: (name) => DC_FIELDS.has(name),
    // ISBNs and years must stay strings.
    parseTagValue: false,
});

// "Saint-Exupéry, Antoine de (1900-1944). Auteur du texte"
function parseCreator(value: string): CandidateAuthor & { role: string } {
    const roleStart = value.lastIndexOf(". ");
    const namePart = roleStart === -1 ? value : value.slice(0, roleStart);
    const role = roleStart === -1 ? "" : value.slice(roleStart + 2);
    const years = namePart.match(/\((\d{4})?[^-)]*-?(\d{4})?[^)]*\)/);
    const [last, first] = namePart
        .replace(/\s*\([^)]*\)\s*/g, "")
        .split(",")
        .map((part) => part.trim());
    return {
        name: first ? `${first} ${last}` : last!,
        ol_key: null,
        birth_year: years?.[1] ? Number(years[1]) : null,
        death_year: years?.[2] ? Number(years[2]) : null,
        role,
    };
}

function toCandidate(dc: DublinCore): BookCandidate | null {
    const identifiers = dc.identifier ?? [];
    const ark = identifiers
        .map((id) => /ark:\/12148\/\w+/.exec(id)?.[0])
        .find(Boolean);
    const fullTitle = dc.title?.[0];
    if (!ark || !fullTitle) return null;

    // "Titre : sous-titre / mention de responsabilité"
    const [titlePart] = fullTitle.split(" / ");
    const [title, ...subtitle] = titlePart!.split(" : ");
    const isbn =
        identifiers
            .filter((id) => id.startsWith("ISBN"))
            .map((id) => toIsbn13(id.replace(/^ISBN\s*/, "")))
            .find(Boolean) ?? null;
    const creators = (dc.creator ?? []).map(parseCreator);
    // Illustrators and translators are creators too; keep the text's authors.
    const writers = creators.filter((creator) =>
        creator.role.startsWith("Auteur du texte"),
    );
    const pages = /\((\d+)\s*p\./.exec(dc.format?.[0] ?? "");

    return {
        source: "bnf",
        source_id: ark,
        isbn13: isbn,
        title: title!.trim(),
        subtitle: subtitle.length ? subtitle.join(" : ").trim() : null,
        authors: (writers.length ? writers : creators).map(
            ({ role: _, ...author }) => author,
        ),
        // "Gallimard (Paris)" → "Gallimard"
        publisher:
            dc.publisher?.[0]?.replace(/(^|[^\s(])\s*\([^()]*\)\s*$/, "$1") ??
            null,
        collection: null,
        format: null,
        page_count: pages ? Number(pages[1]) : null,
        language: languageCode(dc.language?.[0]),
        published_year: parseYear(dc.date?.[0]),
        cover_url: null,
        description: null,
        subjects: (dc.subject ?? []).map((label) => ({
            label,
            source: "bnf" as const,
        })),
        ol_work_key: null,
        first_published_year: null,
    };
}

async function findOne(cql: string): Promise<BookCandidate | null> {
    const params = new URLSearchParams({
        version: "1.2",
        operation: "searchRetrieve",
        query: cql,
        recordSchema: "dublincore",
        maximumRecords: "1",
    });
    const xml = await fetchText(SOURCE, `${BASE}?${params}`);
    if (!xml) return null;
    const dc = parser.parse(xml)?.searchRetrieveResponse?.records?.record?.[0]
        ?.recordData?.dc as DublinCore | undefined;
    return dc ? toCandidate(dc) : null;
}

export const bnf: BookSourceAdapter = {
    byId: (ark) => findOne(`bib.persistentid all "${ark.replaceAll('"', "")}"`),
    byIsbn: (isbn13) => findOne(`bib.isbn all "${isbn13}"`),
};
