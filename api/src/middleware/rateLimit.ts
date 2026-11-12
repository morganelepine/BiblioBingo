import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma.js";
import { env } from "../env.js";
import { HttpError } from "../lib/httpError.js";

type Options = { name: string; windowMs: number; max: number };

// Fixed-window limiter stored in Postgres (rate_limits, shared with Better Auth
// under different keys) so it holds across serverless instances.
// For these rows last_request is the window start, in ms since epoch.
// Keyed by user when authenticated, else by IP.
export function rateLimit({ name, windowMs, max }: Options) {
    return async (req: Request, _res: Response, next: NextFunction) => {
        if (env.NODE_ENV === "test") return next();

        const key = `api:${name}:${req.user?.id ?? req.ip}`;
        const now = BigInt(Date.now());
        const windowStart = now - BigInt(windowMs);

        const [row] = await prisma.$queryRaw<{ count: number }[]>`
            INSERT INTO rate_limits (id, key, count, last_request)
            VALUES (gen_random_uuid(), ${key}, 1, ${now})
            ON CONFLICT (key) DO UPDATE SET
                count = CASE WHEN rate_limits.last_request < ${windowStart} THEN 1 ELSE rate_limits.count + 1 END,
                last_request = CASE WHEN rate_limits.last_request < ${windowStart} THEN ${now} ELSE rate_limits.last_request END
            RETURNING count`;

        if ((row?.count ?? 0) > max)
            throw new HttpError(429, "Too many requests");
        next();
    };
}
