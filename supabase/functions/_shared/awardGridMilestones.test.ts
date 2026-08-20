import { assertEquals } from "jsr:@std/assert@1";
import { awardGridMilestones } from "./awardGridMilestones.ts";
import { withTestUser } from "./testSupport.ts";

async function grantedReasons(
    db: Parameters<typeof awardGridMilestones>[0],
    userId: string,
): Promise<string[]> {
    const { data, error } = await db
        .from("user_cards")
        .select("granted_reason, cards(code)")
        .eq("user_id", userId)
        .not("granted_reason", "is", null);
    if (error) throw error;
    return (data ?? [])
        .filter(
            (row) => (row.cards as unknown as { code: string }).code === "grid",
        )
        .map((row) => row.granted_reason as string)
        .sort((a, b) => Number(a.split("_")[2]) - Number(b.split("_")[2]));
}

Deno.test("grants nothing below the first milestone", () =>
    withTestUser(async (db, userId) => {
        await awardGridMilestones(db, userId, 9);
        assertEquals(await grantedReasons(db, userId), []);
    }),
);

Deno.test("grants every milestone crossed, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        await awardGridMilestones(db, userId, 89);
        assertEquals(await grantedReasons(db, userId), [
            "grid_books_10",
            "grid_books_50",
        ]);
    }),
);

Deno.test("does not re-grant a milestone already earned", () =>
    withTestUser(async (db, userId) => {
        await awardGridMilestones(db, userId, 20);
        await awardGridMilestones(db, userId, 20);
        assertEquals(await grantedReasons(db, userId), ["grid_books_10"]);
    }),
);

Deno.test(
    "grants newly crossed milestones on a later call without duplicating earlier ones",
    () =>
        withTestUser(async (db, userId) => {
            await awardGridMilestones(db, userId, 30);
            await awardGridMilestones(db, userId, 70);
            assertEquals(await grantedReasons(db, userId), [
                "grid_books_10",
                "grid_books_50",
            ]);
        }),
);

Deno.test("grants all five milestones at 170", () =>
    withTestUser(async (db, userId) => {
        await awardGridMilestones(db, userId, 170);
        assertEquals(await grantedReasons(db, userId), [
            "grid_books_10",
            "grid_books_50",
            "grid_books_90",
            "grid_books_130",
            "grid_books_170",
        ]);
    }),
);
