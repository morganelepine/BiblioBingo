import { assertEquals } from "jsr:@std/assert@1";
import { awardJokerMilestones } from "./awardJokerMilestones.ts";
import { withTestUser } from "./testSupport.ts";

async function grantedReasons(
    db: Parameters<typeof awardJokerMilestones>[0],
    userId: string,
): Promise<string[]> {
    const { data, error } = await db
        .from("user_cards")
        .select("granted_reason, card_types(code)")
        .eq("user_id", userId)
        .not("granted_reason", "is", null);
    if (error) throw error;
    return (data ?? [])
        .filter(
            (row) =>
                (row.card_types as unknown as { code: string }).code ===
                "joker",
        )
        .map((row) => row.granted_reason as string)
        .sort((a, b) => Number(a.split("_")[2]) - Number(b.split("_")[2]));
}

Deno.test("grants nothing below the first milestone", () =>
    withTestUser(async (db, userId) => {
        await awardJokerMilestones(db, userId, 24);
        assertEquals(await grantedReasons(db, userId), []);
    }),
);

Deno.test("grants every milestone crossed, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        await awardJokerMilestones(db, userId, 100);
        assertEquals(await grantedReasons(db, userId), [
            "joker_books_30",
            "joker_books_80",
        ]);
    }),
);

Deno.test("does not re-grant a milestone already earned", () =>
    withTestUser(async (db, userId) => {
        await awardJokerMilestones(db, userId, 40);
        await awardJokerMilestones(db, userId, 40);
        assertEquals(await grantedReasons(db, userId), ["joker_books_30"]);
    }),
);

Deno.test(
    "grants newly crossed milestones on a later call without duplicating earlier ones",
    () =>
        withTestUser(async (db, userId) => {
            await awardJokerMilestones(db, userId, 50);
            await awardJokerMilestones(db, userId, 90);
            assertEquals(await grantedReasons(db, userId), [
                "joker_books_30",
                "joker_books_80",
            ]);
        }),
);

Deno.test("grants all five milestones at 190", () =>
    withTestUser(async (db, userId) => {
        await awardJokerMilestones(db, userId, 190);
        assertEquals(await grantedReasons(db, userId), [
            "joker_books_30",
            "joker_books_80",
            "joker_books_120",
            "joker_books_160",
            "joker_books_190",
        ]);
    }),
);
