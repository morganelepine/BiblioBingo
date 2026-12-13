import { XMLParser } from "fast-xml-parser";
import type { BookFormat } from "../../generated/prisma/client.js";
import { firstIsbn13 } from "../isbn.js";
import { fetchText } from "./http.js";
import { languageCode, normalizeText, parseYear } from "./normalize.js";
import type {
    BookCandidate,
    BookSourceAdapter,
    CandidateAuthor,
    Subject,
} from "./types.js";

const SOURCE = "bnf";
const BASE = "https://catalogue.bnf.fr/api/SRU";
const COVER_URL = "https://catalogue.bnf.fr/couverture";

type Subfield = { "#text"?: string; "@_code": string };
type Field = { "@_tag": string; subfield?: Subfield[]; "#text"?: string };
type MarcRecord = { controlfield?: Field[]; datafield?: Field[] };

const parser = new XMLParser({
    removeNSPrefix: true,
    ignoreAttributes: false,
    isArray: (name) =>
        ["record", "controlfield", "datafield", "subfield"].includes(name),
    // ISBNs and years must stay strings.
    parseTagValue: false,
    parseAttributeValue: false,
});

// BnF summaries lose their apostrophes ("l effort") and line breaks
// (paragraphs are separated by 2+ spaces, some non-breaking). In French, a lone c, d, j, l, m, n,
// s, t or "qu" before a vowel or h can only be an elision.
const ELISION = /(?<!\p{L})(qu|[cdjlmnst]) (?=[aeiouyhàâäéèêëîïôöûùüœæ])/giu;

// The BnF marks each line break of the back cover with a run of (non-breaking)
// spaces, mid-sentence wraps included: a paragraph only after a sentence end,
// a non-breaking space after an opening «, a space elsewhere.
const LINE_BREAK = /(\S?)[ \u00a0]{2,}/gu;
const SENTENCE_END = /[.!?…»"”]/u;

function lineBreak(_: string, before: string) {
    if (before === "«") return "«\u00a0";
    return before + (SENTENCE_END.test(before) ? "\n\n" : " ");
}

// A wrap the notice lost between two sentences: "République.Chacun".
const GLUED_SENTENCE = /(\p{Ll}{2})\.(?=\p{Lu}\p{Ll})/gu;

export function cleanBnfSummary(text: string | null): string | null {
    return (
        text
            ?.replace(ELISION, "$1'")
            .replace(LINE_BREAK, lineBreak)
            .replace(GLUED_SENTENCE, "$1. ") ?? null
    );
}

// UNIMARC wraps leading articles in non-sorting markers (NSB/NSE).
const clean = (value: string) =>
    value.replace(/[\u0088\u0089\u0098\u009c]/g, "").trim();

function fields(record: MarcRecord, tag: string): Field[] {
    return (record.datafield ?? []).filter((field) => field["@_tag"] === tag);
}

function subfields(field: Field | undefined, code: string): string[] {
    return (field?.subfield ?? [])
        .filter((sub) => sub["@_code"] === code && sub["#text"])
        .map((sub) => clean(sub["#text"]!));
}

const first = (field: Field | undefined, code: string) =>
    subfields(field, code)[0] ?? null;

// NOID check character of BnF arks, computed on "cb" + record number.
const NOID_DIGITS = "0123456789bcdfghjkmnpqrstvwxz";
function authorArk(recordNumber: string): string {
    const base = `cb${recordNumber}`;
    const sum = [...base].reduce(
        (total, char, index) =>
            total + Math.max(NOID_DIGITS.indexOf(char), 0) * (index + 1),
        0,
    );
    return `ark:/12148/${base}${NOID_DIGITS[sum % NOID_DIGITS.length]}`;
}

// 200$f is the name as printed on the book ("Yana Vagner"); the authority
// heading is a transliteration ("Vagner, Âna"). Use the printed form when found.
function printedName(responsibility: string[], surname: string): string | null {
    const target = normalizeText(surname);
    const segments = responsibility.flatMap((statement) =>
        statement.split(/[;,]|\s(?:et|and)\s/),
    );
    for (const segment of segments) {
        const name = segment.replace(/^.*\bpar\s+/i, "").trim();
        const words = name.split(/\s+/);
        if (words.length <= 5 && normalizeText(name).endsWith(target)) {
            return name;
        }
    }
    return null;
}

const AUTHOR_ROLE = "070";

function authors(record: MarcRecord): CandidateAuthor[] {
    const responsibility = subfields(fields(record, "200")[0], "f");
    const people = ["700", "701"].flatMap((tag) => fields(record, tag));
    const writers = people.filter((field) =>
        subfields(field, "4").includes(AUTHOR_ROLE),
    );
    return (writers.length ? writers : people).flatMap((field) => {
        const surname = first(field, "a");
        if (!surname) return [];
        const forename = first(field, "b");
        // "1973-....", "1900-1944"
        const [, birth, death] =
            /(\d{4})?-(\d{4})?/.exec(first(field, "f") ?? "") ?? [];
        const recordNumber = first(field, "3");
        return [
            {
                name:
                    printedName(responsibility, surname) ??
                    (forename ? `${forename} ${surname}` : surname),
                bnf_ark: recordNumber ? authorArk(recordNumber) : null,
                ol_key: null,
                birth_year: birth ? Number(birth) : null,
                death_year: death ? Number(death) : null,
            },
        ];
    });
}

// 010$b: "br." (broché), "rel." (relié).
function bindingFormat(binding: string | null): BookFormat | null {
    if (!binding) return null;
    if (binding.startsWith("br")) return "paperback";
    if (binding.startsWith("rel")) return "hardcover";
    return null;
}

// 856 links the scans of the cover the BnF catalogue displays.
function coverUrl(record: MarcRecord): string | null {
    const front = fields(record, "856").find((field) =>
        subfields(field, "b").some((label) => label.startsWith("Première")),
    );
    const id = first(front, "u");
    if (!id || !/^\d+$/.test(id)) return null;
    return `${COVER_URL}?appName=NE&idImage=${id}&couverture=1`;
}

// RAMEAU subjects (606) and forms (608, e.g. "Romans", "Bandes dessinées").
function subjects(record: MarcRecord): Subject[] {
    return ["606", "608"].flatMap((tag) =>
        fields(record, tag).flatMap((field) =>
            subfields(field, "a").map((label) => ({
                label,
                source: "bnf" as const,
            })),
        ),
    );
}

function toCandidate(record: MarcRecord): BookCandidate | null {
    const arkField = (record.controlfield ?? []).find(
        (field) => field["@_tag"] === "003",
    );
    const ark = /ark:\/12148\/\w+/.exec(arkField?.["#text"] ?? "")?.[0];
    const titleField = fields(record, "200")[0];
    const title = first(titleField, "a");
    if (!ark || !title) return null;

    const isbnFields = fields(record, "010");
    const isbn = firstIsbn13(
        isbnFields.flatMap((field) => subfields(field, "a")),
    );
    // 210 (older records) or 214 (since 2017): place $a, publisher $c, date $d.
    const imprint = fields(record, "214")[0] ?? fields(record, "210")[0];
    const pages = /(\d+) ?p\./.exec(first(fields(record, "215")[0], "a") ?? "");

    return {
        source: "bnf",
        source_id: ark,
        isbn13: isbn,
        title,
        subtitle: first(titleField, "e"),
        authors: authors(record),
        publisher: first(imprint, "c"),
        collection: first(fields(record, "225")[0], "a"),
        format: bindingFormat(first(isbnFields[0], "b")),
        page_count: pages ? Number(pages[1]) : null,
        language: languageCode(first(fields(record, "101")[0], "a")),
        published_year: parseYear(first(imprint, "d")),
        cover_url: coverUrl(record),
        description: cleanBnfSummary(first(fields(record, "330")[0], "a")),
        subjects: subjects(record),
        ol_work_key: null,
        first_published_year: null,
    };
}

async function find(cql: string, max: number): Promise<BookCandidate[]> {
    const params = new URLSearchParams({
        version: "1.2",
        operation: "searchRetrieve",
        query: cql,
        recordSchema: "unimarcxchange",
        maximumRecords: String(max),
    });
    const xml = await fetchText(SOURCE, `${BASE}?${params}`);
    if (!xml) return [];
    const records: { recordData?: { record?: MarcRecord[] } }[] =
        parser.parse(xml)?.searchRetrieveResponse?.records?.record ?? [];
    return records.flatMap((record) => {
        const marc = record.recordData?.record?.[0];
        const candidate = marc && toCandidate(marc);
        return candidate ? [candidate] : [];
    });
}

const findOne = async (cql: string) => (await find(cql, 1))[0] ?? null;

// Keeps the query URL short; a search page has about 20 hits.
const MAX_COVER_LOOKUPS = 50;

// One request for a whole search page: "bib.isbn any" matches any of the ISBNs.
async function coversByIsbn(isbns: string[]): Promise<Map<string, string>> {
    const wanted = [...new Set(isbns)].slice(0, MAX_COVER_LOOKUPS);
    const candidates = await find(
        `bib.isbn any "${wanted.join(" ")}"`,
        wanted.length,
    );
    return new Map(
        candidates.flatMap((candidate) =>
            candidate.isbn13 && candidate.cover_url
                ? [[candidate.isbn13, candidate.cover_url] as const]
                : [],
        ),
    );
}

export const bnf: BookSourceAdapter = {
    byId: (ark) => findOne(`bib.persistentid all "${ark.replaceAll('"', "")}"`),
    byIsbn: (isbn13) => findOne(`bib.isbn all "${isbn13}"`),
    coversByIsbn,
};
