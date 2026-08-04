import { assertEquals } from "jsr:@std/assert@1";
import { awardBadgesForMetric } from "./awardBadgesForMetric.ts";
import { withTestUser } from "./testSupport.ts";

// Relies on the real books_read_count badges seeded by schema.sql rather than inserting fakes
// (premiere-page@1, infatigable@25, bibliophage@50, insatiable@100, legendaire@150)

Deno.test("awards nothing when value is below every threshold", () =>
    withTestUser(async (db, userId) => {
        const result = await awardBadgesForMetric(db, userId, "books_read_count", 0);
        assertEquals(result, []);
    }));

Deno.test("awards badges whose threshold is met, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        const result = await awardBadgesForMetric(db, userId, "books_read_count", 30);
        const codes = result.map((b) => b.code);
        assertEquals(codes.includes("premiere-page"), true);
        assertEquals(codes.includes("infatigable"), true);
        assertEquals(codes.includes("bibliophage"), false);
    }));

Deno.test("does not re-award badges already earned", () =>
    withTestUser(async (db, userId) => {
        await awardBadgesForMetric(db, userId, "books_read_count", 30);
        const second = await awardBadgesForMetric(db, userId, "books_read_count", 30);
        assertEquals(second, []);
    }));

Deno.test("awards a threshold-less badge regardless of value", () =>
    withTestUser(async (db, userId) => {
        const result = await awardBadgesForMetric(db, userId, "favorite_book_set");
        assertEquals(result.some((b) => b.code === "pepite"), true);
    }));
