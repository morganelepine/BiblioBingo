import type { CandidateAuthor } from "./types.js";

// Lowercase, no accents, single spaces: for keyword matching and dedup.
export function normalizeText(value: string): string {
    return value
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

// One person spelled by two sources: "J.K. Rowling" = "J. K. Rowling".
// Same as the SQL in findOrCreateAuthor (search_key, then letters and digits).
export const nameKey = (name: string) =>
    normalizeText(name).replace(/[^\p{L}\p{N}]/gu, "");

type PersonMarks = Pick<
    CandidateAuthor,
    "bnf_ark" | "birth_year" | "death_year"
>;

const differ = (a: unknown, b: unknown) => a != null && b != null && a !== b;

// Two namesakes are one person unless something tells them apart: another BnF
// id or contradicting dates (the two Alexandre Dumas, 1802 and 1824). Another
// Open Library id doesn't count: Open Library has duplicates.
export const samePerson = (a: PersonMarks, b: PersonMarks) =>
    !differ(a.bnf_ark, b.bnf_ark) &&
    !differ(a.birth_year, b.birth_year) &&
    !differ(a.death_year, b.death_year);

// BnF and Open Library use MARC codes ("fre", "/languages/fre"); we store ISO 639-1.
const MARC_TO_ISO: Record<string, string> = {
    fre: "fr",
    eng: "en",
    ger: "de",
    spa: "es",
    ita: "it",
    por: "pt",
    dut: "nl",
    jpn: "ja",
};

export function languageCode(value: string | null | undefined): string | null {
    if (!value) return null;
    const code = value.split("/").pop()!.toLowerCase();
    if (code.length === 2) return code;
    return MARC_TO_ISO[code] ?? null;
}

// A work can't be first published after any of its editions: the smallest year wins.
export function earliestYear(...years: (number | null)[]): number | null {
    const known = years.filter((year): year is number => year !== null);
    return known.length ? Math.min(...known) : null;
}

export function parseYear(value: string | null | undefined): number | null {
    const match = value == null ? null : /\b(\d{4})\b/.exec(value);
    return match ? Number(match[1]) : null;
}

const ENTITIES: Record<string, string> = {
    "&nbsp;": " ",
    "&amp;": "&",
    "&quot;": '"',
    "&#39;": "'",
    "&lt;": "<",
    "&gt;": ">",
};

// Sources that only know a name (Google Books, manual entries).
export function authorFromName(name: string): CandidateAuthor {
    return {
        name,
        bnf_ark: null,
        ol_key: null,
        birth_year: null,
        death_year: null,
    };
}

// Google Books descriptions are HTML; the app renders plain text.
export function stripHtml(html: string): string {
    return html
        .replace(/<br\s*\/?>|<\/p>/gi, "\n")
        .replace(/<[^<>]*>/g, "")
        .replace(
            new RegExp(Object.keys(ENTITIES).join("|"), "g"),
            (entity) => ENTITIES[entity]!,
        )
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

// Catalogue notes sometimes quote the back cover: `La 4ème de couv. indique :"…"`.
const BACK_COVER_PREFIX =
    /^\s*(?:(?:la|en)\s+)?(?:4\s*(?:e|è|ème|eme)|quatrième)\s+de\s+couv(?:\.|erture)?\s*(?:indique|porte|:)?\s*:?\s*/i;

export function cleanDescription(text: string | null): string | null {
    if (!text) return null;
    const withoutPrefix = text.replace(BACK_COVER_PREFIX, "");
    let unquoted = text;
    if (
        withoutPrefix !== text &&
        (withoutPrefix.startsWith('"') ||
            withoutPrefix.startsWith("«") ||
            withoutPrefix.startsWith("“"))
    ) {
        unquoted = withoutPrefix.slice(1).trim();
        if (
            unquoted.endsWith('"') ||
            unquoted.endsWith("»") ||
            unquoted.endsWith("”")
        ) {
            unquoted = unquoted.slice(0, -1).trimEnd();
        }
    }
    return unquoted.trim() || null;
}

// Sources drop the leading article ("Nuit des temps") or shout the title
// ("NUIT DES TEMPS"): the same title for matching, a worse one for display.
const LEADING_ARTICLE = /^(?:(?:le|la|les|un|une|des|the|an) |l['’] ?)/;

export const titleKey = (title: string) =>
    normalizeText(title).replace(LEADING_ARTICLE, "");

const hasArticle = (title: string) => titleKey(title) !== normalizeText(title);

const isShouting = (title: string) =>
    /\p{L}.*\p{L}/u.test(title) && title === title.toLocaleUpperCase("fr");

const titleScore = (title: string) =>
    (hasArticle(title) ? 2 : 0) + (isShouting(title) ? 0 : 1);

// Sentence case for an all-caps title; proper nouns are lost, legibility wins.
export function tidyTitle(title: string): string {
    if (!isShouting(title)) return title;
    const lower = title.toLocaleLowerCase("fr");
    return lower.charAt(0).toLocaleUpperCase("fr") + lower.slice(1);
}

// Among titles equal but for the article and case, the most complete one,
// in the given order on a tie; other titles are never picked over the first.
export function bestTitle(titles: string[]): string {
    const key = titleKey(titles[0]!);
    const best = titles
        .filter((title) => titleKey(title) === key)
        .reduce((kept, title) =>
            titleScore(title) > titleScore(kept) ? title : kept,
        );
    return tidyTitle(best);
}

export const isBetterTitle = (title: string, than: string) =>
    titleKey(title) === titleKey(than) && titleScore(title) > titleScore(than);
