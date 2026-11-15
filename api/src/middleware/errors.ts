import * as Sentry from "@sentry/node";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../lib/httpError.js";

// 4xx for expected rejections, a bare "Internal error" 500 for the rest.
export async function errorHandler(
    error: unknown,
    req: Request,
    res: Response,
    _next: NextFunction,
) {
    // Overrides publicCache: an error (a 404 before the admin fills a catalogue,
    // a transient 500) must not stay on the CDN once the data is there.
    res.set("Cache-Control", "no-store");
    if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
        return;
    }
    if (error instanceof z.ZodError) {
        res.status(400).json({
            error: "Invalid request",
            issues: z.flattenError(error),
        });
        return;
    }
    console.error(`${req.method} ${req.path} failed:`, error);
    Sentry.captureException(error, {
        extra: { method: req.method, path: req.path },
    });
    // A Vercel function can be frozen as soon as it responds: flush first,
    // like the Edge Functions did. Only costs time on this rare 500 path.
    await Sentry.flush(2000);
    res.status(500).json({ error: "Internal error" });
}

export function notFound(_req: Request, res: Response) {
    res.status(404).json({ error: "Not found" });
}
