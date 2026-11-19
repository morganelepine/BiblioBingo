import * as Sentry from "@sentry/node";

// A slow source must not hold the whole search: the others still answer.
const TIMEOUT_MS = 3000;
// Open Library asks API clients to identify themselves.
const USER_AGENT = "BiblioBingo (https://bibliobingo.fr)";

// null on 404; throws on any other failure (callers use Promise.allSettled).
// The span is named after the source, never the URL: Google's carries the key.
async function get(source: string, url: string): Promise<Response | null> {
    return Sentry.startSpan(
        { name: `book source ${source}`, op: "http.client" },
        async () => {
            const response = await fetch(url, {
                headers: { "User-Agent": USER_AGENT },
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
            if (response.status === 404) return null;
            if (!response.ok) {
                throw new Error(`${source}: HTTP ${response.status}`);
            }
            return response;
        },
    );
}

export async function fetchJson<T>(source: string, url: string): Promise<T | null> {
    const response = await get(source, url);
    return response ? ((await response.json()) as T) : null;
}

export async function fetchText(source: string, url: string): Promise<string | null> {
    const response = await get(source, url);
    return response ? response.text() : null;
}
