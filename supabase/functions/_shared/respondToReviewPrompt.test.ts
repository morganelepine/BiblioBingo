import { assertEquals } from "jsr:@std/assert@1";
import { respondToReviewPrompt } from "./respondToReviewPrompt.ts";
import { withTestUser } from "./testSupport.ts";

Deno.test("liked=true records the response and grants a Joker", () =>
    withTestUser(async (db, userId) => {
        await respondToReviewPrompt(db, userId, true, null);

        const { data: profile, error: profileError } = await db
            .from("profiles")
            .select(
                "review_prompt_responded_at, review_prompt_liked, review_prompt_feedback",
            )
            .eq("id", userId)
            .single();
        if (profileError) throw profileError;
        assertEquals(profile.review_prompt_liked, true);
        assertEquals(profile.review_prompt_feedback, null);
        assertEquals(typeof profile.review_prompt_responded_at, "string");

        const { data: cards, error: cardsError } = await db
            .from("user_cards")
            .select("granted_reason, cards(code)")
            .eq("user_id", userId);
        if (cardsError) throw cardsError;
        assertEquals(cards?.length, 1);
        assertEquals(
            (cards?.[0].cards as unknown as { code: string }).code,
            "joker",
        );
        assertEquals(cards?.[0].granted_reason, "review_prompt");
    }),
);

Deno.test("liked=false records the response, feedback, and grants nothing", () =>
    withTestUser(async (db, userId) => {
        await respondToReviewPrompt(db, userId, false, "  Trop de pubs  ");

        const { data: profile, error: profileError } = await db
            .from("profiles")
            .select("review_prompt_liked, review_prompt_feedback")
            .eq("id", userId)
            .single();
        if (profileError) throw profileError;
        assertEquals(profile.review_prompt_liked, false);
        assertEquals(profile.review_prompt_feedback, "Trop de pubs");

        const { data: cards, error: cardsError } = await db
            .from("user_cards")
            .select("id")
            .eq("user_id", userId);
        if (cardsError) throw cardsError;
        assertEquals(cards?.length, 0);
    }),
);

Deno.test("a second call is a no-op (no extra Joker, first answer kept)", () =>
    withTestUser(async (db, userId) => {
        await respondToReviewPrompt(db, userId, true, null);
        await respondToReviewPrompt(db, userId, false, "changed my mind");

        const { data: profile, error: profileError } = await db
            .from("profiles")
            .select("review_prompt_liked")
            .eq("id", userId)
            .single();
        if (profileError) throw profileError;
        assertEquals(profile.review_prompt_liked, true);

        const { data: cards, error: cardsError } = await db
            .from("user_cards")
            .select("id")
            .eq("user_id", userId);
        if (cardsError) throw cardsError;
        assertEquals(cards?.length, 1);
    }),
);

Deno.test("blank feedback is stored as null", () =>
    withTestUser(async (db, userId) => {
        await respondToReviewPrompt(db, userId, false, "   ");

        const { data: profile, error: profileError } = await db
            .from("profiles")
            .select("review_prompt_feedback")
            .eq("id", userId)
            .single();
        if (profileError) throw profileError;
        assertEquals(profile.review_prompt_feedback, null);
    }),
);
