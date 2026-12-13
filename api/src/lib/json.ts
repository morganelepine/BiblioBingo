import { Prisma } from "../generated/prisma/client.js";

// The app was written against PostgREST's JSON, which Prisma's values don't match:
// - `date` columns came as "YYYY-MM-DD" (the app compares them as strings);
// - `numeric` columns came as numbers, whereas Decimal serializes as a string.
// Every `@db.Date` field of schema.prisma (checked by test/json.test.ts).
export const DATE_ONLY_FIELDS = new Set([
    "valid_from",
    "valid_until",
    "extended_until",
    "day",
]);

// Express "json replacer". JSON.stringify has already applied toJSON to `value`,
// so the original Date/Decimal is read from the holder (`this`).
export function jsonReplacer(
    this: Record<string, unknown>,
    key: string,
    value: unknown,
): unknown {
    const raw = this[key];
    if (raw instanceof Prisma.Decimal) return raw.toNumber();
    if (raw instanceof Date && DATE_ONLY_FIELDS.has(key)) {
        return raw.toISOString().slice(0, 10);
    }
    return value;
}
