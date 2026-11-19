import type { NextFunction, Request, Response } from "express";

const cacheFor =
    (seconds: number, staleSeconds: number) =>
    (_req: Request, res: Response, next: NextFunction) => {
        res.set(
            "Cache-Control",
            `public, s-maxage=${seconds}, stale-while-revalidate=${staleSeconds}`,
        );
        next();
    };

// For anonymous, same-for-everyone reads only. Vercel's CDN serves the cached copy,
// which spares a function invocation and a Neon wake-up from scale-to-zero.
// Trade-off: an admin change shows up after at most a minute (plus a background refresh).
export const publicCache = cacheFor(60, 300);

// Book search and ISBN lookups: identical for every reader, and each miss costs
// calls to Open Library / Google Books (daily quota). Trade-off: a book imported
// meanwhile shows up in a cached search after at most an hour; and the CDN answers
// a cached URL without running requireAuth (the data is public catalogue data).
export const bookSearchCache = cacheFor(3600, 86_400);
