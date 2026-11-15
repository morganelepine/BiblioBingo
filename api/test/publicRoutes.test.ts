import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestBadge,
    createTestTemplate,
    createTestTheme,
    createTestUser,
    ensureCardCatalogue,
} from "./fixtures.js";

const DAY = 24 * 60 * 60 * 1000;
const dateOnly = (date: Date) => date.toISOString().slice(0, 10);

describe("GET /app-version", () => {
    afterEach(() => prisma.appVersionRequirement.deleteMany());

    it("is readable without an account, and cacheable", async () => {
        await prisma.appVersionRequirement.upsert({
            where: { id: 1 },
            create: { min_supported_version: "1.2.0", latest_version: "1.3.0" },
            update: { min_supported_version: "1.2.0", latest_version: "1.3.0" },
        });

        const res = await request(app).get("/app-version").expect(200);

        expect(res.body).toEqual({
            min_supported_version: "1.2.0",
            latest_version: "1.3.0",
            update_message: null,
            store_url_ios: null,
            store_url_android: null,
        });
        expect(res.headers["cache-control"]).toContain("public");
    });

    it("is an uncached 404 when not configured", async () => {
        await prisma.appVersionRequirement.deleteMany();
        const res = await request(app).get("/app-version").expect(404);
        expect(res.headers["cache-control"]).toBe("no-store");
    });
});

describe("GET /templates/guest", () => {
    it("returns the current 12-cell constant edition, cells in order", async () => {
        const now = Date.now();
        const themes = [
            await createTestTheme("genre", { periods: ["summer"] }),
            await createTestTheme("author"),
        ];
        await createTestTemplate({
            validFrom: new Date(now - 400 * DAY),
            validUntil: new Date(now - 40 * DAY),
            themeIds: themes,
        });
        const current = await createTestTemplate({
            validFrom: new Date(now - 30 * DAY),
            validUntil: new Date(now + 300 * DAY),
            themeIds: [...themes].reverse(),
        });

        const res = await request(app).get("/templates/guest").expect(200);

        expect(res.body.id).toBe(current.id);
        expect(res.body.cells.map((cell: { position: number }) => cell.position)).toEqual([0, 1]);
        expect(res.body.cells[1]).toMatchObject({
            theme_id: themes[0],
            theme: { id: themes[0], category: "genre", periods: ["summer"] },
        });
    });

    it("is null when no edition is in force", async () => {
        const now = Date.now();
        await createTestTemplate({
            validFrom: new Date(now - 400 * DAY),
            validUntil: new Date(now - 40 * DAY),
        });
        const res = await request(app).get("/templates/guest").expect(200);
        expect(res.body).toBeNull();
    });
});

describe("GET /templates?kind=thematic", () => {
    it("lists unarchived thematic templates by start date", async () => {
        const now = Date.now();
        const later = await createTestTemplate({
            kind: "thematic",
            validFrom: new Date(now + 10 * DAY),
            validUntil: new Date(now + 40 * DAY),
        });
        const sooner = await createTestTemplate({
            kind: "thematic",
            validFrom: new Date(now - 10 * DAY),
            validUntil: new Date(now + 20 * DAY),
        });
        const archived = await createTestTemplate({ kind: "thematic" });
        await prisma.bingoTemplate.update({
            where: { id: archived.id },
            data: { archived_at: new Date() },
        });
        const constant = await createTestTemplate();

        const res = await request(app).get("/templates?kind=thematic").expect(200);

        const ids = res.body.map((template: { id: string }) => template.id);
        expect(ids.indexOf(sooner.id)).toBeLessThan(ids.indexOf(later.id));
        expect(ids).not.toContain(archived.id);
        expect(ids).not.toContain(constant.id);
        expect(res.body.find((t: { id: string }) => t.id === sooner.id)).toEqual({
            id: sooner.id,
            title: sooner.title,
            grid_size: 12,
            valid_from: dateOnly(new Date(now - 10 * DAY)),
            valid_until: dateOnly(new Date(now + 20 * DAY)),
        });
    });

    it("requires a kind", async () => {
        await request(app).get("/templates").expect(400);
    });
});

describe("GET /favorite-books", () => {
    it("lists complete favourite books, without who they belong to", async () => {
        const withBook = await createTestUser();
        const titleOnly = await createTestUser();
        await prisma.profile.update({
            where: { id: withBook.id },
            data: { favorite_book_title: "Titre test", favorite_book_author: "Autrice test" },
        });
        await prisma.profile.update({
            where: { id: titleOnly.id },
            data: { favorite_book_title: "Sans autrice" },
        });

        const res = await request(app).get("/favorite-books").expect(200);

        expect(res.body).toContainEqual({ book_title: "Titre test", book_author: "Autrice test" });
        expect(res.body).not.toContainEqual(
            expect.objectContaining({ book_title: "Sans autrice" }),
        );
    });
});

describe("catalogues", () => {
    it.each(["/badges", "/cards"])("%s refuses a signed-out request", async (path) => {
        await request(app).get(path).expect(401);
    });

    it("lists the badges for a signed-in user, never publicly cached", async () => {
        const user = await createSignedInUser();
        const criteria = { metric: "books_read_count", threshold: 3 };
        const badge = await createTestBadge(criteria);

        const res = await user.agent.get("/badges").expect(200);

        expect(res.body).toContainEqual({
            id: badge.id,
            code: badge.code,
            label: badge.code,
            description: badge.code,
            icon: null,
            criteria,
        });
        expect(res.headers["cache-control"] ?? "").not.toContain("public");
    });

    it("lists the card types for a signed-in user", async () => {
        const user = await createSignedInUser();
        const cards = await ensureCardCatalogue();

        const res = await user.agent.get("/cards").expect(200);

        expect(res.body).toContainEqual(
            expect.objectContaining({ id: cards.swap, code: "swap", coming_soon: true }),
        );
    });
});
