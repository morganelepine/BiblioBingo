import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth, type AuthUser } from "../auth.js";
import { prisma } from "../db/prisma.js";
import { env } from "../env.js";
import { HttpError } from "../lib/httpError.js";

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

// The user id always comes from the session, never from the request body.
export async function requireAuth(
    req: Request,
    _res: Response,
    next: NextFunction,
) {
    const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
    });
    if (!session) throw new HttpError(401, "Unauthorized");
    req.user = session.user;
    next();
}

// For handlers mounted behind requireAuth.
export function currentUser(req: Request): AuthUser {
    if (!req.user) throw new HttpError(401, "Unauthorized");
    return req.user;
}

// Must run after requireAuth.
export async function requireAdmin(
    req: Request,
    _res: Response,
    next: NextFunction,
) {
    const profile = await prisma.profile.findUnique({
        where: { id: currentUser(req).id },
        select: { is_admin: true },
    });
    if (!profile?.is_admin) throw new HttpError(403, "Forbidden");
    next();
}

export function requireCron(req: Request, _res: Response, next: NextFunction) {
    const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
    const actual = Buffer.from(req.get("authorization") ?? "");
    if (
        actual.length !== expected.length ||
        !timingSafeEqual(actual, expected)
    ) {
        throw new HttpError(401, "Unauthorized");
    }
    next();
}
