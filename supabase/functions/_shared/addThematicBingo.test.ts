import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { addThematicBingo, AddThematicBingoError } from "./addThematicBingo.ts";
import { withTestUser } from "./testSupport.ts";

async function createTemplate(
    db: SupabaseClient,
    validFrom: string,
    validUntil: string,
    gridSize = 3,
): Promise<{ templateId: string; cleanup: () => Promise<void> }> {
    const { data, error } = await db
        .from("bingo_templates")
        .insert({
            title: `test-thematic-${crypto.randomUUID()}`,
            grid_size: gridSize,
            kind: "thematic",
            valid_from: validFrom,
            valid_until: validUntil,
        })
        .select("id")
        .single();
    if (error) throw error;
    return {
        templateId: data.id as string,
        cleanup: async () => {
            await db.from("bingo_templates").delete().eq("id", data.id);
        },
    };
}

async function grantGridCard(db: SupabaseClient, userId: string) {
    const { data: cardType, error: cardTypeError } = await db
        .from("cards")
        .select("id")
        .eq("code", "grid")
        .single();
    if (cardTypeError) throw cardTypeError;

    const { error } = await db.from("user_cards").insert({
        user_id: userId,
        card_type_id: cardType.id,
    });
    if (error) throw error;
}

async function availableGridCardCount(db: SupabaseClient, userId: string) {
    const { data, error } = await db
        .from("user_cards")
        .select("id, cards!inner(code)")
        .eq("user_id", userId)
        .eq("status", "available")
        .eq("cards.code", "grid");
    if (error) throw error;
    return (data ?? []).length;
}

Deno.test("adds a valid template without a grid card", () =>
    withTestUser(async (db, userId) => {
        const template = await createTemplate(db, "2000-01-01", "2999-12-31");
        try {
            const bingoId = await addThematicBingo(
                db,
                userId,
                template.templateId,
                false,
            );

            const { data: bingo, error } = await db
                .from("user_bingos")
                .select("template_id, user_id")
                .eq("id", bingoId)
                .single();
            if (error) throw error;
            assertEquals(bingo.template_id, template.templateId);
            assertEquals(bingo.user_id, userId);
        } finally {
            await template.cleanup();
        }
    }),
);

Deno.test("rejects a coming_soon template without a grid card", () =>
    withTestUser(async (db, userId) => {
        const template = await createTemplate(db, "2999-01-01", "2999-12-31");
        try {
            await assertRejects(
                () => addThematicBingo(db, userId, template.templateId, false),
                AddThematicBingoError,
            );
        } finally {
            await template.cleanup();
        }
    }),
);

Deno.test(
    "unlocks a coming_soon template with a grid card, and consumes it",
    () =>
        withTestUser(async (db, userId) => {
            const template = await createTemplate(
                db,
                "2999-01-01",
                "2999-12-31",
            );
            await grantGridCard(db, userId);
            try {
                const bingoId = await addThematicBingo(
                    db,
                    userId,
                    template.templateId,
                    true,
                );

                const { data: bingo, error } = await db
                    .from("user_bingos")
                    .select("template_id")
                    .eq("id", bingoId)
                    .single();
                if (error) throw error;
                assertEquals(bingo.template_id, template.templateId);

                assertEquals(await availableGridCardCount(db, userId), 0);

                const { data: spentCard, error: spentError } = await db
                    .from("user_cards")
                    .select("status, used_on_grid_id")
                    .eq("user_id", userId)
                    .single();
                if (spentError) throw spentError;
                assertEquals(spentCard.status, "used");
                assertEquals(spentCard.used_on_grid_id, template.templateId);
            } finally {
                await template.cleanup();
            }
        }),
);

Deno.test("rejects spending a grid card on an already-valid template", () =>
    withTestUser(async (db, userId) => {
        const template = await createTemplate(db, "2000-01-01", "2999-12-31");
        await grantGridCard(db, userId);
        try {
            await assertRejects(
                () => addThematicBingo(db, userId, template.templateId, true),
                AddThematicBingoError,
            );
            // The card must survive the rejection untouched.
            assertEquals(await availableGridCardCount(db, userId), 1);
        } finally {
            await template.cleanup();
        }
    }),
);

Deno.test(
    "rejects unlocking a coming_soon template with no grid card available",
    () =>
        withTestUser(async (db, userId) => {
            const template = await createTemplate(
                db,
                "2999-01-01",
                "2999-12-31",
            );
            try {
                await assertRejects(
                    () =>
                        addThematicBingo(db, userId, template.templateId, true),
                    AddThematicBingoError,
                );
            } finally {
                await template.cleanup();
            }
        }),
);

Deno.test("rejects an already-expired template", () =>
    withTestUser(async (db, userId) => {
        const template = await createTemplate(db, "2000-01-01", "2000-12-31");
        try {
            await assertRejects(
                () => addThematicBingo(db, userId, template.templateId, false),
                AddThematicBingoError,
            );
        } finally {
            await template.cleanup();
        }
    }),
);

Deno.test("rejects a template already added by this user", () =>
    withTestUser(async (db, userId) => {
        const template = await createTemplate(db, "2000-01-01", "2999-12-31");
        try {
            await addThematicBingo(db, userId, template.templateId, false);
            await assertRejects(
                () => addThematicBingo(db, userId, template.templateId, false),
                AddThematicBingoError,
            );
        } finally {
            await template.cleanup();
        }
    }),
);
