import { assertEquals } from "jsr:@std/assert@1";
import { grantStartingCards } from "./grantStartingCards.ts";
import { withTestUser } from "./testSupport.ts";

Deno.test("grants exactly one joker to a fresh user", () =>
    withTestUser(async (db, userId) => {
        await grantStartingCards(db, userId);

        const { data, error } = await db
            .from("user_cards")
            .select("status, card_types(code)")
            .eq("user_id", userId);
        if (error) throw error;

        assertEquals(data?.length, 1);
        assertEquals(
            (data![0].card_types as unknown as { code: string }).code,
            "joker",
        );
        assertEquals(data![0].status, "available");
    }));

Deno.test("does not grant a second card on a repeated call", () =>
    withTestUser(async (db, userId) => {
        await grantStartingCards(db, userId);
        await grantStartingCards(db, userId);

        const { data, error } = await db
            .from("user_cards")
            .select("id")
            .eq("user_id", userId);
        if (error) throw error;

        assertEquals(data?.length, 1);
    }));
