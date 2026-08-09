import { assertEquals } from "jsr:@std/assert@1";
import { awardRecoMilestones } from "./awardRecoMilestones.ts";
import { withTestUser } from "./testSupport.ts";

async function grantedReasons(
    db: Parameters<typeof awardRecoMilestones>[0],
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
                "reco",
        )
        .map((row) => row.granted_reason as string)
        .sort(
            (a, b) => Number(a.split("_")[2]) - Number(b.split("_")[2]),
        );
}

Deno.test("grants nothing below the first milestone", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 39);
        assertEquals(await grantedReasons(db, userId), []);
    }),
);

Deno.test("grants every milestone crossed, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 100);
        assertEquals(await grantedReasons(db, userId), [
            "reco_books_40",
            "reco_books_90",
        ]);
    }),
);

Deno.test("does not re-grant a milestone already earned", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 50);
        await awardRecoMilestones(db, userId, 50);
        assertEquals(await grantedReasons(db, userId), ["reco_books_40"]);
    }),
);

Deno.test(
    "grants newly crossed milestones on a later call without duplicating earlier ones",
    () =>
        withTestUser(async (db, userId) => {
            await awardRecoMilestones(db, userId, 60);
            await awardRecoMilestones(db, userId, 95);
            assertEquals(await grantedReasons(db, userId), [
                "reco_books_40",
                "reco_books_90",
            ]);
        }),
);

Deno.test("grants all five milestones at 200", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 200);
        assertEquals(await grantedReasons(db, userId), [
            "reco_books_40",
            "reco_books_90",
            "reco_books_130",
            "reco_books_170",
            "reco_books_200",
        ]);
    }),
);
