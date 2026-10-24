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
        await awardGridMilestones(db, userId, 4);
        assertEquals(await grantedReasons(db, userId), []);
    }),
);

Deno.test("grants every milestone crossed, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        await awardGridMilestones(db, userId, 119);
        assertEquals(await grantedReasons(db, userId), [
            "grid_books_5",
            "grid_books_40",
        ]);
    }),
);

Deno.test("does not re-grant a milestone already earned", () =>
    withTestUser(async (db, userId) => {
        await awardGridMilestones(db, userId, 5);
        await awardGridMilestones(db, userId, 5);
        assertEquals(await grantedReasons(db, userId), ["grid_books_5"]);
    }),
);

Deno.test(
    "grants newly crossed milestones on a later call without duplicating earlier ones",
    () =>
        withTestUser(async (db, userId) => {
            await awardGridMilestones(db, userId, 5);
            await awardGridMilestones(db, userId, 40);
            assertEquals(await grantedReasons(db, userId), [
                "grid_books_5",
                "grid_books_40",
            ]);
        }),
);

Deno.test("grants all five milestones at 250", () =>
    withTestUser(async (db, userId) => {
        await awardGridMilestones(db, userId, 250);
        assertEquals(await grantedReasons(db, userId), [
            "grid_books_5",
            "grid_books_40",
            "grid_books_120",
            "grid_books_180",
            "grid_books_250",
        ]);
    }),
);
