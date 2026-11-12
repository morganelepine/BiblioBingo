import type { NextFunction, Request, Response } from "express";

// One JSON line per request, picked up by Vercel's logs. The path only, never
// the query string or body: auth links carry tokens in their query.
export function requestLogger(req: Request, res: Response, next: NextFunction) {
    const start = performance.now();
    res.on("finish", () => {
        console.log(
            JSON.stringify({
                method: req.method,
                path: req.path,
                status: res.statusCode,
                ms: Math.round(performance.now() - start),
                user: req.user?.id,
            }),
        );
    });
    next();
}
