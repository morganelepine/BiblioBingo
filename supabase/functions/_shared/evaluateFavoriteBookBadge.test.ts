import { assertEquals } from "jsr:@std/assert@1";
import { evaluateFavoriteBookBadge } from "./evaluateFavoriteBookBadge.ts";
import { withTestUser } from "./testSupport.ts";

// Relies on the real "pepite" badge seeded by schema.sql rather than inserting a fake one
// criteria: {"metric": "favorite_book_set"}

Deno.test("awards nothing when no favorite book is set", () =>
    withTestUser(async (db, userId) => {
        const result = await evaluateFavoriteBookBadge(db, userId);
        assertEquals(result, []);
    }));

Deno.test("awards pepite when a favorite book is set", () =>
    withTestUser(async (db, userId) => {
        const { error } = await db
            .from("profiles")
            .update({ favorite_book_title: "Dune", favorite_book_author: "Frank Herbert" })
            .eq("id", userId);
        if (error) throw error;

        const result = await evaluateFavoriteBookBadge(db, userId);
        assertEquals(result.some((b) => b.code === "pepite"), true);
    }));

Deno.test("does not re-award an already-earned badge", () =>
    withTestUser(async (db, userId) => {
        const { error } = await db
            .from("profiles")
            .update({ favorite_book_title: "Dune", favorite_book_author: "Frank Herbert" })
            .eq("id", userId);
        if (error) throw error;

        await evaluateFavoriteBookBadge(db, userId);
        const secondResult = await evaluateFavoriteBookBadge(db, userId);
        assertEquals(secondResult, []);
    }));
