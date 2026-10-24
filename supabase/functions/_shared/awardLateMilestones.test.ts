import { assertEquals } from "jsr:@std/assert@1";
import { awardLateMilestones } from "./awardLateMilestones.ts";
import { withTestUser } from "./testSupport.ts";

async function grantedReasons(
    db: Parameters<typeof awardLateMilestones>[0],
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
            (row) => (row.cards as unknown as { code: string }).code === "late",
        )
        .map((row) => row.granted_reason as string)
        .sort((a, b) => Number(a.split("_")[2]) - Number(b.split("_")[2]));
}

Deno.test("grants nothing below the first milestone", () =>
    withTestUser(async (db, userId) => {
        await awardLateMilestones(db, userId, 24);
        assertEquals(await grantedReasons(db, userId), []);
    }),
);

Deno.test("grants every milestone crossed, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        await awardLateMilestones(db, userId, 159);
        assertEquals(await grantedReasons(db, userId), [
            "late_books_25",
            "late_books_90",
        ]);
    }),
);

Deno.test("does not re-grant a milestone already earned", () =>
    withTestUser(async (db, userId) => {
        await awardLateMilestones(db, userId, 25);
        await awardLateMilestones(db, userId, 25);
        assertEquals(await grantedReasons(db, userId), ["late_books_25"]);
    }),
);

Deno.test(
    "grants newly crossed milestones on a later call without duplicating earlier ones",
    () =>
        withTestUser(async (db, userId) => {
            await awardLateMilestones(db, userId, 25);
            await awardLateMilestones(db, userId, 90);
            assertEquals(await grantedReasons(db, userId), [
                "late_books_25",
                "late_books_90",
            ]);
        }),
);

Deno.test("grants all four milestones at 230", () =>
    withTestUser(async (db, userId) => {
        await awardLateMilestones(db, userId, 230);
        assertEquals(await grantedReasons(db, userId), [
            "late_books_25",
            "late_books_90",
            "late_books_160",
            "late_books_230",
        ]);
    }),
);
