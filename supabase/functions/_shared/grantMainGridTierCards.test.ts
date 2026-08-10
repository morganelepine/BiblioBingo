import { assertEquals } from "jsr:@std/assert@1";
import { grantMainGridTierCards } from "./grantMainGridTierCards.ts";
import { createTestBingo, withTestUser } from "./testSupport.ts";

async function grantedCodes(
    db: Parameters<typeof grantMainGridTierCards>[0],
    userId: string,
) {
    const { data, error } = await db
        .from("user_cards")
        .select("cards(code)")
        .eq("user_id", userId)
        .eq("granted_reason", "main_grid_tier");
    if (error) throw error;
    return (data ?? [])
        .map((row) => (row.cards as unknown as { code: string }).code)
        .sort();
}

Deno.test("grants nothing below the 24-cell tier", () =>
    withTestUser(async (db, userId) => {
        const { cleanup } = await createTestBingo(db, userId, {
            gridSize: 12,
            isMain: true,
        });
        try {
            await grantMainGridTierCards(db, userId);
            assertEquals(await grantedCodes(db, userId), []);
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("grants a single Joker at 24+", () =>
    withTestUser(async (db, userId) => {
        const { cleanup } = await createTestBingo(db, userId, {
            gridSize: 24,
            isMain: true,
        });
        try {
            await grantMainGridTierCards(db, userId);
            assertEquals(await grantedCodes(db, userId), ["joker"]);
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("grants a Joker and a Reco at 48+", () =>
    withTestUser(async (db, userId) => {
        const { cleanup } = await createTestBingo(db, userId, {
            gridSize: 48,
            isMain: true,
        });
        try {
            await grantMainGridTierCards(db, userId);
            assertEquals(await grantedCodes(db, userId), ["joker", "reco"]);
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("does not stack duplicates on a repeated call at the same tier", () =>
    withTestUser(async (db, userId) => {
        const { cleanup } = await createTestBingo(db, userId, {
            gridSize: 48,
            isMain: true,
        });
        try {
            await grantMainGridTierCards(db, userId);
            await grantMainGridTierCards(db, userId);
            assertEquals(await grantedCodes(db, userId), ["joker", "reco"]);
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("tops up the Reco after a later upgrade from 24 to 48", () =>
    withTestUser(async (db, userId) => {
        const { userBingoId, cleanup } = await createTestBingo(db, userId, {
            gridSize: 24,
            isMain: true,
        });
        try {
            await grantMainGridTierCards(db, userId);
            assertEquals(await grantedCodes(db, userId), ["joker"]);

            const { error } = await db
                .from("user_bingos")
                .update({ grid_size: 48 })
                .eq("id", userBingoId);
            if (error) throw error;

            await grantMainGridTierCards(db, userId);
            assertEquals(await grantedCodes(db, userId), ["joker", "reco"]);
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("grants nothing when the user has no main grid", () =>
    withTestUser(async (db, userId) => {
        await grantMainGridTierCards(db, userId);
        assertEquals(await grantedCodes(db, userId), []);
    }),
);
