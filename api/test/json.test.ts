import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { Prisma } from "../src/generated/prisma/client.js";
import { DATE_ONLY_FIELDS, jsonReplacer } from "../src/lib/json.js";

describe("jsonReplacer", () => {
    it("is the app's JSON replacer", () => {
        expect(app.get("json replacer")).toBe(jsonReplacer);
    });

    it("serializes like PostgREST did", () => {
        const json = JSON.stringify(
            {
                book_rating: new Prisma.Decimal("4.5"),
                valid_until: new Date("2026-12-31T00:00:00.000Z"),
                nested: [{ extended_until: new Date("2027-01-15T00:00:00.000Z") }],
                read_at: new Date("2026-11-13T08:30:00.000Z"),
                title: "valid_until",
                missing: null,
            },
            jsonReplacer,
        );
        expect(JSON.parse(json)).toEqual({
            book_rating: 4.5,
            valid_until: "2026-12-31",
            nested: [{ extended_until: "2027-01-15" }],
            read_at: "2026-11-13T08:30:00.000Z",
            title: "valid_until",
            missing: null,
        });
    });

    it("knows every @db.Date field of the schema", () => {
        const schema = readFileSync("prisma/schema.prisma", "utf8");
        const dateFields = [...schema.matchAll(/^\s*(\w+)\s+DateTime\??\s.*@db\.Date\b/gm)].map(
            (match) => match[1],
        );
        expect(new Set(dateFields)).toEqual(DATE_ONLY_FIELDS);
    });
});
