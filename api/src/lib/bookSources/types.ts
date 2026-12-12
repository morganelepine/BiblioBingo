import type { BookFormat } from "../../generated/prisma/client.js";

export const EXTERNAL_SOURCES = [
    "bnf",
    "open_library",
    "google_books",
] as const;
export type ExternalSource = (typeof EXTERNAL_SOURCES)[number];

export type CandidateAuthor = {
    name: string;
    bnf_ark: string | null;
    ol_key: string | null;
    birth_year: number | null;
    death_year: number | null;
};

// The source is kept because genre matching trusts some vocabularies more.
export type Subject = { label: string; source: ExternalSource };

// One edition as a source describes it, normalised to our columns.
// Work-level fields (description, subjects, ol_work_key, first_published_year)
// ride along because the sources return them with the edition.
export type BookCandidate = {
    source: ExternalSource;
    source_id: string;
    isbn13: string | null;
    title: string;
    subtitle: string | null;
    authors: CandidateAuthor[];
    publisher: string | null;
    collection: string | null;
    format: BookFormat | null;
    page_count: number | null;
    language: string | null;
    published_year: number | null;
    cover_url: string | null;
    description: string | null;
    subjects: Subject[];
    ol_work_key: string | null;
    first_published_year: number | null;
};

export type SearchHit = {
    source: ExternalSource;
    source_id: string;
    // Lets the import go straight to the ISBN lookups, without reading the hit first.
    isbn13: string | null;
    title: string;
    authors: string[];
    cover_url: string | null;
    first_published_year: number | null;
    edition_count: number | null;
    ol_work_key: string | null;
};

export type BookSourceAdapter = {
    byId(id: string): Promise<BookCandidate | null>;
    byIsbn(isbn13: string): Promise<BookCandidate | null>;
    // Only sources good at free-text search implement it (not the BnF).
    search?(query: string): Promise<SearchHit[]>;
    // Covers of many editions in one request, keyed by ISBN-13 (the BnF).
    coversByIsbn?(isbns: string[]): Promise<Map<string, string>>;
};

// Injected into the catalogue service, so tests can replace the network.
export type BookSources = Record<ExternalSource, BookSourceAdapter>;
