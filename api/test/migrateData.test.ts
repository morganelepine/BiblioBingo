import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma.js";
import { buildUpsert, countRows, upsertAll } from "../scripts/migrateData/sql.js";
import {
    migrateGrantReason,
    toAuthRows,
    translatePeriods,
} from "../scripts/migrateData/transforms.js";
import { trackForCleanup } from "./fixtures.js";

describe("translatePeriods", () => {
    it("translates the French periods, keeps order, accepts none", () => {
        expect(translatePeriods(["été", "hiver", "printemps", "automne"])).toEqual([
            "summer",
            "winter",
            "spring",
            "autumn",
        ]);
        expect(translatePeriods(null)).toEqual([]);
    });

    it("throws on an unknown period", () => {
        expect(() => translatePeriods(["summer"])).toThrow("Unknown theme period");
    });
});

describe("toAuthRows", () => {
    const base = {
        id: randomUUID(),
        email: "Lectrice@Example.com",
        email_confirmed_at: new Date("2026-01-02T00:00:00Z"),
        encrypted_password: "$2a$10$abcdefghijklmnopqrstuv",
        created_at: new Date("2026-01-01T00:00:00Z"),
        updated_at: null,
    };

    it("keeps the id and the bcrypt hash, lowercases the e-mail", () => {
        const { user, account } = toAuthRows(base);
        expect(user).toMatchObject({
            id: base.id,
            email: "lectrice@example.com",
            email_verified: true,
            name: "",
            updated_at: base.created_at,
        });
        expect(account).toMatchObject({
            id: base.id,
            account_id: base.id,
            user_id: base.id,
            provider_id: "credential",
            password: base.encrypted_password,
        });
    });

    it("keeps an unconfirmed address unverified", () => {
        expect(toAuthRows({ ...base, email_confirmed_at: null }).user.email_verified).toBe(false);
    });

    it("throws without an e-mail or a bcrypt hash", () => {
        expect(() => toAuthRows({ ...base, email: null })).toThrow("no e-mail");
        expect(() => toAuthRows({ ...base, encrypted_password: null })).toThrow("bcrypt");
        expect(() => toAuthRows({ ...base, encrypted_password: "plain" })).toThrow("bcrypt");
    });
});

describe("migrateGrantReason", () => {
    it("ties a legacy size-tier card to the main grid's edition year", () => {
        expect(migrateGrantReason("main_grid_tier", new Date("2026-01-01"))).toBe(
            "main_grid_tier:2026",
        );
    });

    it("keeps every other reason as is", () => {
        for (const reason of ["starting_joker", "joker_books_10", "review_prompt", "thematic_bingo:x", null]) {
            expect(migrateGrantReason(reason, null)).toBe(reason);
        }
    });

    it("throws for a size-tier card without a main grid", () => {
        expect(() => migrateGrantReason("main_grid_tier", null)).toThrow("without a main grid");
    });
});

describe("buildUpsert", () => {
    it("upserts on the key and updates every other column", () => {
        const { text, values } = buildUpsert("themes", [
            { id: "a", label: "A" },
            { id: "b", label: "B" },
        ]);
        expect(text).toBe(
            'INSERT INTO "themes" ("id", "label") VALUES ($1, $2), ($3, $4) ' +
                'ON CONFLICT ("id") DO UPDATE SET "label" = EXCLUDED."label"',
        );
        expect(values).toEqual(["a", "A", "b", "B"]);
    });

    it("refuses rows with different columns or odd identifiers", () => {
        expect(() => buildUpsert("themes", [{ id: "a" }, { label: "B" }])).toThrow("same columns");
        expect(() => buildUpsert('themes"; DROP', [{ id: "a" }])).toThrow("identifier");
    });
});

describe("upsertAll (real Postgres)", () => {
    // Checked by test/setupEnv.ts (never dev or prod).
    const client = new pg.Client({ connectionString: process.env.TEST_DIRECT_URL });
    beforeAll(() => client.connect());
    afterAll(() => client.end());

    it("counts several tables in one query, schema-qualified or not", async () => {
        expect(await countRows(client, ["themes", "public.cards"])).toEqual({
            themes: await prisma.theme.count(),
            "public.cards": await prisma.card.count(),
        });
    });

    it("is idempotent: a rerun updates the rows instead of duplicating them", async () => {
        const id = randomUUID();
        trackForCleanup("themes", id);
        const row = { id, label: "[test] avant", category: "genre", periods: ["spring"] };

        await upsertAll(client, "themes", [row]);
        await upsertAll(client, "themes", [{ ...row, label: "[test] après", periods: ["winter"] }]);

        const themes = await prisma.theme.findMany({ where: { id } });
        expect(themes).toHaveLength(1);
        expect(themes[0]).toMatchObject({ label: "[test] après", periods: ["winter"] });
    });
});
