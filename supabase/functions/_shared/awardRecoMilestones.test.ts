import { assertEquals } from "jsr:@std/assert@1";
import { awardRecoMilestones } from "./awardRecoMilestones.ts";
import { withTestUser } from "./testSupport.ts";

async function grantedReasons(
    db: Parameters<typeof awardRecoMilestones>[0],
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
            (row) =>
                (row.cards as unknown as { code: string }).code === "reco",
        )
        .map((row) => row.granted_reason as string)
        .sort(
            (a, b) => Number(a.split("_")[2]) - Number(b.split("_")[2]),
        );
}

Deno.test("grants nothing below the first milestone", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 29);
        assertEquals(await grantedReasons(db, userId), []);
    }),
);

Deno.test("grants every milestone crossed, not the ones above it", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 169);
        assertEquals(await grantedReasons(db, userId), [
            "reco_books_30",
            "reco_books_110",
        ]);
    }),
);

Deno.test("does not re-grant a milestone already earned", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 30);
        await awardRecoMilestones(db, userId, 30);
        assertEquals(await grantedReasons(db, userId), ["reco_books_30"]);
    }),
);

Deno.test(
    "grants newly crossed milestones on a later call without duplicating earlier ones",
    () =>
        withTestUser(async (db, userId) => {
            await awardRecoMilestones(db, userId, 30);
            await awardRecoMilestones(db, userId, 110);
            assertEquals(await grantedReasons(db, userId), [
                "reco_books_30",
                "reco_books_110",
            ]);
        }),
);

Deno.test("grants all four milestones at 240", () =>
    withTestUser(async (db, userId) => {
        await awardRecoMilestones(db, userId, 240);
        assertEquals(await grantedReasons(db, userId), [
            "reco_books_30",
            "reco_books_110",
            "reco_books_170",
            "reco_books_240",
        ]);
    }),
);
