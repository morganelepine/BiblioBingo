import type { NextFunction, Request, Response } from "express";

// For anonymous, same-for-everyone reads only. Vercel's CDN serves the cached copy,
// which spares a function invocation and a Neon wake-up from scale-to-zero.
// Trade-off: an admin change shows up after at most a minute (plus a background refresh).
export function publicCache(_req: Request, res: Response, next: NextFunction) {
    res.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    next();
}
