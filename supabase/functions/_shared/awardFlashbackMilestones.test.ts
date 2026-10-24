import { assertEquals } from "jsr:@std/assert@1";
import { awardFlashbackMilestones } from "./awardFlashbackMilestones.ts";
import { withTestUser } from "./testSupport.ts";

async function grantedReasons(
    db: Parameters<typeof awardFlashbackMilestones>[0],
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
            (row) => (row.cards as unknown as { code: string }).code === "flashback",
        )
        .map((row) => row.granted_reason as string)
        .sort((a, b) => Number(a.split("_")[2]) - Number(b.split("_")[2]));
}

Deno.test("grants nothing below the first milestone", () =>
    withTestUser(async (db, userId) => {
        await awardFlashbackMilestones(db, userId, 19);
        assertEquals(await grantedReasons(db, userId), []);
    }),
);

Deno.test("grants every milestone crossed, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        await awardFlashbackMilestones(db, userId, 149);
        assertEquals(await grantedReasons(db, userId), [
            "flashback_books_20",
            "flashback_books_80",
        ]);
    }),
);

Deno.test("does not re-grant a milestone already earned", () =>
    withTestUser(async (db, userId) => {
        await awardFlashbackMilestones(db, userId, 20);
        await awardFlashbackMilestones(db, userId, 20);
        assertEquals(await grantedReasons(db, userId), ["flashback_books_20"]);
    }),
);

Deno.test(
    "grants newly crossed milestones on a later call without duplicating earlier ones",
    () =>
        withTestUser(async (db, userId) => {
            await awardFlashbackMilestones(db, userId, 20);
            await awardFlashbackMilestones(db, userId, 80);
            assertEquals(await grantedReasons(db, userId), [
                "flashback_books_20",
                "flashback_books_80",
            ]);
        }),
);

Deno.test("grants all four milestones at 220", () =>
    withTestUser(async (db, userId) => {
        await awardFlashbackMilestones(db, userId, 220);
        assertEquals(await grantedReasons(db, userId), [
            "flashback_books_20",
            "flashback_books_80",
            "flashback_books_150",
            "flashback_books_220",
        ]);
    }),
);
