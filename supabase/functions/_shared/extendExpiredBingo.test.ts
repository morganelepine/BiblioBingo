import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
    addOneMonth,
    extendExpiredBingo,
    ExtendExpiredBingoError,
} from "./extendExpiredBingo.ts";
import { createTestUser, withTestUser } from "./testSupport.ts";

async function createGrid(
    db: SupabaseClient,
    userId: string,
    options: { kind?: "constant" | "thematic"; validUntil: string },
): Promise<{ userBingoId: string; templateId: string; cleanup: () => Promise<void> }> {
    const { data: template, error: templateError } = await db
        .from("bingo_templates")
        .insert({
            title: `test-late-${crypto.randomUUID()}`,
            grid_size: 3,
            kind: options.kind ?? "thematic",
            valid_from: "2000-01-01",
            valid_until: options.validUntil,
        })
        .select("id")
        .single();
    if (templateError) throw templateError;

    const { data: bingo, error: bingoError } = await db
        .from("user_bingos")
        .insert({
            user_id: userId,
            template_id: template.id,
            title: "test",
            grid_size: 3,
            is_main: false,
        })
        .select("id")
        .single();
    if (bingoError) throw bingoError;

    return {
        userBingoId: bingo.id as string,
        templateId: template.id as string,
        cleanup: async () => {
            await db.from("user_bingos").delete().eq("id", bingo.id);
            await db.from("bingo_templates").delete().eq("id", template.id);
        },
    };
}

async function grantLateCard(db: SupabaseClient, userId: string) {
    const { data: cardType, error: cardTypeError } = await db
        .from("cards")
        .select("id")
        .eq("code", "late")
        .single();
    if (cardTypeError) throw cardTypeError;

    const { error } = await db.from("user_cards").insert({
        user_id: userId,
        card_type_id: cardType.id,
    });
    if (error) throw error;
}

async function availableLateCardCount(db: SupabaseClient, userId: string) {
    const { data, error } = await db
        .from("user_cards")
        .select("id, cards!inner(code)")
        .eq("user_id", userId)
        .eq("status", "available")
        .eq("cards.code", "late");
    if (error) throw error;
    return (data ?? []).length;
}

async function extendedUntilOf(db: SupabaseClient, userBingoId: string) {
    const { data, error } = await db
        .from("user_bingos")
        .select("extended_until")
        .eq("id", userBingoId)
        .single();
    if (error) throw error;
    return data.extended_until as string | null;
}

Deno.test("addOneMonth clamps to the last day of the next month", () => {
    assertEquals(addOneMonth("2026-10-22"), "2026-11-22");
    assertEquals(addOneMonth("2026-01-31"), "2026-02-28");
    assertEquals(addOneMonth("2026-12-15"), "2027-01-15");
});

Deno.test("reopens an expired thematic grid for one month, and consumes the card", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId, { validUntil: "2000-12-31" });
        await grantLateCard(db, userId);
        try {
            const extendedUntil = await extendExpiredBingo(db, userId, grid.userBingoId);

            assertEquals(
                extendedUntil,
                addOneMonth(new Date().toISOString().slice(0, 10)),
            );
            assertEquals(await extendedUntilOf(db, grid.userBingoId), extendedUntil);
            assertEquals(await availableLateCardCount(db, userId), 0);

            const { data: spentCard, error } = await db
                .from("user_cards")
                .select("status, used_on_grid_id")
                .eq("user_id", userId)
                .single();
            if (error) throw error;
            assertEquals(spentCard.status, "used");
            assertEquals(spentCard.used_on_grid_id, grid.templateId);
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects a grid that has not expired", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId, { validUntil: "2999-12-31" });
        await grantLateCard(db, userId);
        try {
            await assertRejects(
                () => extendExpiredBingo(db, userId, grid.userBingoId),
                ExtendExpiredBingoError,
            );
            assertEquals(await availableLateCardCount(db, userId), 1);
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects a grid already reopened once", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId, { validUntil: "2000-12-31" });
        await grantLateCard(db, userId);
        await grantLateCard(db, userId);
        try {
            await extendExpiredBingo(db, userId, grid.userBingoId);
            await assertRejects(
                () => extendExpiredBingo(db, userId, grid.userBingoId),
                ExtendExpiredBingoError,
            );
            assertEquals(await availableLateCardCount(db, userId), 1);
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects a constant grid", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId, {
            kind: "constant",
            validUntil: "2000-12-31",
        });
        await grantLateCard(db, userId);
        try {
            await assertRejects(
                () => extendExpiredBingo(db, userId, grid.userBingoId),
                ExtendExpiredBingoError,
            );
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects another user's grid", () =>
    withTestUser(async (db, userId) => {
        const owner = await createTestUser(db);
        const grid = await createGrid(db, owner.userId, { validUntil: "2000-12-31" });
        await grantLateCard(db, userId);
        try {
            await assertRejects(
                () => extendExpiredBingo(db, userId, grid.userBingoId),
                ExtendExpiredBingoError,
            );
            assertEquals(await extendedUntilOf(db, grid.userBingoId), null);
        } finally {
            await grid.cleanup();
            await owner.cleanup();
        }
    }),
);

Deno.test("rejects reopening with no late card available", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId, { validUntil: "2000-12-31" });
        try {
            await assertRejects(
                () => extendExpiredBingo(db, userId, grid.userBingoId),
                ExtendExpiredBingoError,
            );
            assertEquals(await extendedUntilOf(db, grid.userBingoId), null);
        } finally {
            await grid.cleanup();
        }
    }),
);
