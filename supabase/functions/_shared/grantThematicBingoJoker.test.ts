import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { grantThematicBingoJoker } from "./grantThematicBingoJoker.ts";
import { createTestBingo, withTestUser } from "./testSupport.ts";

async function grantedCards(
    db: Parameters<typeof grantThematicBingoJoker>[0],
    userId: string,
) {
    const { data, error } = await db
        .from("user_cards")
        .select("granted_reason, cards(code)")
        .eq("user_id", userId);
    if (error) throw error;
    return data ?? [];
}

Deno.test("grants a Joker for a thematic grid of 6+ cells", () =>
    withTestUser(async (db, userId) => {
        const { userBingoId, templateId, cleanup } = await createTestBingo(
            db,
            userId,
            { kind: "thematic", gridSize: 6 },
        );
        try {
            await grantThematicBingoJoker(db, userId, userBingoId);

            const cards = await grantedCards(db, userId);
            assertEquals(cards.length, 1);
            assertEquals(
                (cards[0].cards as unknown as { code: string }).code,
                "joker",
            );
            assertEquals(
                cards[0].granted_reason,
                `thematic_bingo:${templateId}`,
            );
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("grants nothing for a 3-cell thematic grid", () =>
    withTestUser(async (db, userId) => {
        const { userBingoId, cleanup } = await createTestBingo(db, userId, {
            kind: "thematic",
            gridSize: 3,
        });
        try {
            await grantThematicBingoJoker(db, userId, userBingoId);
            assertEquals((await grantedCards(db, userId)).length, 0);
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("does not re-grant after removing and re-adding the same template", () =>
    withTestUser(async (db, userId) => {
        const first = await createTestBingo(db, userId, {
            kind: "thematic",
            gridSize: 6,
        });
        await grantThematicBingoJoker(db, userId, first.userBingoId);

        // Simulate useRemoveBingo: only the user_bingos row is deleted,
        // the template and the already-granted user_cards row survive.
        await db.from("user_bingos").delete().eq("id", first.userBingoId);

        const { data: second, error } = await db
            .from("user_bingos")
            .insert({
                user_id: userId,
                template_id: first.templateId,
                title: "re-added",
                grid_size: 6,
                is_main: false,
            })
            .select("id")
            .single();
        if (error) throw error;

        try {
            await grantThematicBingoJoker(db, userId, second.id as string);
            assertEquals((await grantedCards(db, userId)).length, 1);
        } finally {
            await db.from("user_bingos").delete().eq("id", second.id);
            await db.from("bingo_templates").delete().eq(
                "id",
                first.templateId,
            );
        }
    }),
);

Deno.test("rejects a constant (non-thematic) grid", () =>
    withTestUser(async (db, userId) => {
        const { userBingoId, cleanup } = await createTestBingo(db, userId, {
            kind: "constant",
        });
        try {
            await assertRejects(() =>
                grantThematicBingoJoker(db, userId, userBingoId)
            );
        } finally {
            await cleanup();
        }
    }),
);

Deno.test("rejects a grid belonging to another user", () =>
    withTestUser((db, ownerId) =>
        withTestUser(async (db2, otherUserId) => {
            const { userBingoId, cleanup } = await createTestBingo(
                db,
                ownerId,
                { kind: "thematic", gridSize: 6 },
            );
            try {
                await assertRejects(() =>
                    grantThematicBingoJoker(db2, otherUserId, userBingoId)
                );
            } finally {
                await cleanup();
            }
        })
    ));
