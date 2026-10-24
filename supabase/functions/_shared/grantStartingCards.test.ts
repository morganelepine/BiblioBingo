import { assertEquals } from "jsr:@std/assert@1";
import { grantStartingCards } from "./grantStartingCards.ts";
import { withTestUser } from "./testSupport.ts";

Deno.test("grants a joker, a reco, a grid, a late and a flashback card to a fresh user", () =>
    withTestUser(async (db, userId) => {
        await grantStartingCards(db, userId);

        const { data, error } = await db
            .from("user_cards")
            .select("status, cards(code)")
            .eq("user_id", userId);
        if (error) throw error;

        const codes = (data ?? [])
            .map((row) => (row.cards as unknown as { code: string }).code)
            .sort();
        assertEquals(codes, ["flashback", "grid", "joker", "late", "reco"]);
        assertEquals(
            data?.every((row) => row.status === "available"),
            true,
        );
    }),
);

Deno.test("does not grant extra cards on a repeated call", () =>
    withTestUser(async (db, userId) => {
        await grantStartingCards(db, userId);
        await grantStartingCards(db, userId);

        const { data, error } = await db
            .from("user_cards")
            .select("id")
            .eq("user_id", userId);
        if (error) throw error;

        assertEquals(data?.length, 5);
    }),
);

Deno.test("does not grant extra cards when called concurrently", () =>
    withTestUser(async (db, userId) => {
        await Promise.all([
            grantStartingCards(db, userId),
            grantStartingCards(db, userId),
            grantStartingCards(db, userId),
            grantStartingCards(db, userId),
            grantStartingCards(db, userId),
        ]);

        const { data, error } = await db
            .from("user_cards")
            .select("id")
            .eq("user_id", userId);
        if (error) throw error;

        assertEquals(data?.length, 5);
    }),
);
