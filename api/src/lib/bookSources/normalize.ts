// Lowercase, no accents, single spaces: for keyword matching and dedup.
export function normalizeText(value: string): string {
    return value
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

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

// Google Books descriptions are HTML; the app renders plain text.
export function stripHtml(html: string): string {
    return html
        .replace(/<br\s*\/?>|<\/p>/gi, "\n")
        .replace(/<[^<>]*>/g, "")
        .replace(
            /&nbsp;|&amp;|&quot;|&#39;|&lt;|&gt;/g,
            (entity) => ENTITIES[entity]!,
        )
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}
