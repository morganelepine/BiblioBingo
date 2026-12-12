import { env } from "../../env.js";
import { firstIsbn13 } from "../isbn.js";
import { fetchJson } from "./http.js";
import {
    authorFromName,
    languageCode,
    parseYear,
    stripHtml,
} from "./normalize.js";
import type { BookCandidate, BookSourceAdapter, SearchHit } from "./types.js";

const SOURCE = "google_books";
const BASE = "https://www.googleapis.com/books/v1/volumes";

type Volume = {
    id: string;
    volumeInfo: {
        title: string;
        subtitle?: string;
        authors?: string[];
        publisher?: string;
        publishedDate?: string;
        description?: string;
        industryIdentifiers?: { type: string; identifier: string }[];
        pageCount?: number;
        categories?: string[];
        imageLinks?: { thumbnail?: string; smallThumbnail?: string };
        language?: string;
    };
};

type VolumeList = { items?: Volume[] };

function url(path: string, params: Record<string, string> = {}): string {
    const query = new URLSearchParams({
        ...params,
        key: env.GOOGLE_BOOKS_KEY!,
    });
    return `${BASE}${path}?${query}`;
}

// Google serves http thumbnails with a fake page curl.
function coverOf(volume: Volume): string | null {
    const link =
        volume.volumeInfo.imageLinks?.thumbnail ??
        volume.volumeInfo.imageLinks?.smallThumbnail;
    return link?.replace(/^http:/, "https:").replace("&edge=curl", "") ?? null;
}

const isbnOf = (volume: Volume) =>
    firstIsbn13(
        (volume.volumeInfo.industryIdentifiers ?? []).map(
            (identifier) => identifier.identifier,
        ),
    );

function toCandidate(volume: Volume): BookCandidate {
    const info = volume.volumeInfo;
    const isbn = isbnOf(volume);
    return {
        source: "google_books",
        source_id: volume.id,
        isbn13: isbn,
        title: info.title,
        subtitle: info.subtitle ?? null,
        authors: (info.authors ?? []).map((author) => authorFromName(author)),
        publisher: info.publisher ?? null,
        collection: null,
        format: null,
        page_count: info.pageCount ?? null,
        language: languageCode(info.language),
        published_year: parseYear(info.publishedDate),
        cover_url: coverOf(volume),
        description: info.description ? stripHtml(info.description) : null,
        subjects: (info.categories ?? []).map((label) => ({
            label,
            source: "google_books" as const,
        })),
        ol_work_key: null,
        first_published_year: null,
    };
}

async function search(query: string): Promise<SearchHit[]> {
    const result = await fetchJson<VolumeList>(
        SOURCE,
        url("", {
            q: query,
            maxResults: "10",
            printType: "books",
            langRestrict: "fr",
        }),
    );
    return (result?.items ?? []).map((volume) => ({
        source: "google_books" as const,
        source_id: volume.id,
        isbn13: isbnOf(volume),
        title: volume.volumeInfo.title,
        authors: volume.volumeInfo.authors ?? [],
        cover_url: coverOf(volume),
        first_published_year: null,
        edition_count: null,
        ol_work_key: null,
    }));
}

function volume(id: string) {
    return fetchJson<Volume>(SOURCE, url(`/${encodeURIComponent(id)}`));
}

const enabled: BookSourceAdapter = {
    byId: async (id) => {
        const found = await volume(id);
        return found ? toCandidate(found) : null;
    },
    byIsbn: async (isbn13) => {
        const result = await fetchJson<VolumeList>(
            SOURCE,
            url("", { q: `isbn:${isbn13}`, maxResults: "1" }),
        );
        const hit = result?.items?.[0];
        if (!hit) return null;
        // Search results carry the description as flat text;
        // the volume itself has it in HTML, with its paragraphs.
        return toCandidate((await volume(hit.id)) ?? hit);
    },
    search,
};

// Without a key Google's anonymous quota is zero: skip it instead of failing.
const disabled: BookSourceAdapter = {
    byId: async () => null,
    byIsbn: async () => null,
    search: async () => [],
};

export const googleBooks = env.GOOGLE_BOOKS_KEY ? enabled : disabled;
