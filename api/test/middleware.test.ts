import express from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma.js";
import {
    currentUser,
    requireAdmin,
    requireAuth,
    requireCron,
} from "../src/middleware/auth.js";
import { errorHandler } from "../src/middleware/errors.js";
import { createVerifiedUser } from "./support.js";

// A throwaway app exercising the middlewares on their own,
// before any real route uses them.
const app = express();
app.get("/me", requireAuth, (req, res) => {
    res.json({ id: currentUser(req).id });
});
app.get("/admin", requireAuth, requireAdmin, (_req, res) => {
    res.json({ ok: true });
});
app.get("/cron", requireCron, (_req, res) => {
    res.json({ ok: true });
});
app.use(errorHandler);

describe("requireAuth", () => {
    let user: Awaited<ReturnType<typeof createVerifiedUser>>;
    beforeAll(async () => {
        user = await createVerifiedUser();
    });
    afterAll(() => user.cleanup());

    it("rejects a request without a session", async () => {
        await request(app).get("/me").expect(401, { error: "Unauthorized" });
    });

    it("rejects a forged session cookie", async () => {
        await request(app)
            .get("/me")
            .set("Cookie", "better-auth.session_token=forged")
            .expect(401);
    });

    it("resolves the user from the session", async () => {
        const res = await request(app)
            .get("/me")
            .set("Cookie", user.cookie)
            .expect(200);
        expect(res.body).toEqual({ id: user.userId });
    });
});

describe("requireAdmin", () => {
    let user: Awaited<ReturnType<typeof createVerifiedUser>>;
    beforeAll(async () => {
        user = await createVerifiedUser();
    });
    afterAll(() => user.cleanup());

    it("rejects a non-admin user", async () => {
        await request(app).get("/admin").set("Cookie", user.cookie).expect(403);
    });

    it("lets an admin through", async () => {
        await prisma.profile.update({
            where: { id: user.userId },
            data: { is_admin: true },
        });
        await request(app).get("/admin").set("Cookie", user.cookie).expect(200);
    });
});

describe("requireCron", () => {
    it("rejects a missing or wrong secret", async () => {
        await request(app).get("/cron").expect(401);
        await request(app)
            .get("/cron")
            .set("Authorization", "Bearer nope")
            .expect(401);
    });

    it("accepts the cron secret", async () => {
        await request(app)
            .get("/cron")
            .set("Authorization", `Bearer ${process.env.CRON_SECRET}`)
            .expect(200);
    });
});
