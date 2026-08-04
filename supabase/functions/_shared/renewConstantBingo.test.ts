import { assertEquals, assertNotEquals } from "jsr:@std/assert@1";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { renewConstantBingos } from "./renewConstantBingo.ts";
import { withTestUser } from "./testSupport.ts";

async function createConstantTemplate(
    db: SupabaseClient,
    options: {
        gridSize: number;
        validFrom: string;
        validUntil: string;
        title?: string;
    },
): Promise<string> {
    const { data, error } = await db
        .from("bingo_templates")
        .insert({
            title: options.title ?? `test-template-${crypto.randomUUID()}`,
            grid_size: options.gridSize,
            kind: "constant",
            valid_from: options.validFrom,
            valid_until: options.validUntil,
        })
        .select("id")
        .single();
    if (error) throw error;
    return data.id as string;
}

async function setMainBingo(
    db: SupabaseClient,
    userId: string,
    templateId: string,
    gridSize: number,
): Promise<string> {
    const { data: bingo, error: bingoError } = await db
        .from("user_bingos")
        .insert({
            user_id: userId,
            template_id: templateId,
            title: "main",
            grid_size: gridSize,
            is_main: true,
        })
        .select("id")
        .single();
    if (bingoError) throw bingoError;

    const { error: profileError } = await db
        .from("profiles")
        .update({ main_user_bingo_id: bingo.id })
        .eq("id", userId);
    if (profileError) throw profileError;

    return bingo.id as string;
}

// user_bingos -> bingo_templates is `on delete restrict`, so the user's row have to go first —
// deleting the test user only cascades user_bingos, never the templates, which aren't owned by any user.
async function cleanupTemplates(
    db: SupabaseClient,
    userId: string,
    templateIds: string[],
): Promise<void> {
    await db.from("user_bingos").delete().eq("user_id", userId);
    for (const id of templateIds) {
        await db.from("bingo_templates").delete().eq("id", id);
    }
}

Deno.test(
    "does not renew a user whose main grid's template hasn't expired yet",
    () =>
        withTestUser(async (db, userId) => {
            const templateId = await createConstantTemplate(db, {
                gridSize: 24,
                validFrom: "2000-01-01",
                validUntil: "2999-12-31",
            });
            try {
                const mainBingoId = await setMainBingo(
                    db,
                    userId,
                    templateId,
                    24,
                );

                await renewConstantBingos(db);

                const { data: profile, error } = await db
                    .from("profiles")
                    .select("main_user_bingo_id")
                    .eq("id", userId)
                    .single();
                if (error) throw error;
                assertEquals(profile.main_user_bingo_id, mainBingoId);
            } finally {
                await cleanupTemplates(db, userId, [templateId]);
            }
        }),
);

Deno.test(
    "does not renew a user when no current edition has been published yet",
    () =>
        withTestUser(async (db, userId) => {
            const templateId = await createConstantTemplate(db, {
                gridSize: 36,
                validFrom: "2020-01-01",
                validUntil: "2020-12-31",
            });
            try {
                const mainBingoId = await setMainBingo(
                    db,
                    userId,
                    templateId,
                    36,
                );

                await renewConstantBingos(db);

                const { data: profile, error } = await db
                    .from("profiles")
                    .select("main_user_bingo_id")
                    .eq("id", userId)
                    .single();
                if (error) throw error;
                assertEquals(profile.main_user_bingo_id, mainBingoId);
            } finally {
                await cleanupTemplates(db, userId, [templateId]);
            }
        }),
);

Deno.test(
    "renews a user's main grid to the current edition of the same grid_size",
    () =>
        withTestUser(async (db, userId) => {
            const oldTemplateId = await createConstantTemplate(db, {
                gridSize: 12,
                title: "La bibliothèque 2025",
                validFrom: "2020-01-01",
                validUntil: "2020-12-31",
            });
            const newTemplateId = await createConstantTemplate(db, {
                gridSize: 12,
                title: "La bibliothèque 2026",
                validFrom: "2000-01-01",
                validUntil: "2999-12-31",
            });
            try {
                const oldBingoId = await setMainBingo(
                    db,
                    userId,
                    oldTemplateId,
                    12,
                );

                const result = await renewConstantBingos(db);
                assertEquals(result.renewed >= 1, true);

                const { data: profile, error: profileError } = await db
                    .from("profiles")
                    .select("main_user_bingo_id")
                    .eq("id", userId)
                    .single();
                if (profileError) throw profileError;
                assertNotEquals(profile.main_user_bingo_id, oldBingoId);

                const { data: newBingo, error: newBingoError } = await db
                    .from("user_bingos")
                    .select("is_main, template_id")
                    .eq("id", profile.main_user_bingo_id)
                    .single();
                if (newBingoError) throw newBingoError;
                assertEquals(newBingo.is_main, true);
                assertEquals(newBingo.template_id, newTemplateId);

                const { data: oldBingo, error: oldBingoError } = await db
                    .from("user_bingos")
                    .select("is_main")
                    .eq("id", oldBingoId)
                    .single();
                if (oldBingoError) throw oldBingoError;
                assertEquals(oldBingo.is_main, false);
            } finally {
                await cleanupTemplates(db, userId, [
                    oldTemplateId,
                    newTemplateId,
                ]);
            }
        }),
);

Deno.test("running it twice does not renew the same user again", () =>
    withTestUser(async (db, userId) => {
        const oldTemplateId = await createConstantTemplate(db, {
            gridSize: 12,
            validFrom: "2020-01-01",
            validUntil: "2020-12-31",
        });
        const newTemplateId = await createConstantTemplate(db, {
            gridSize: 12,
            validFrom: "2000-01-01",
            validUntil: "2999-12-31",
        });
        try {
            await setMainBingo(db, userId, oldTemplateId, 12);

            await renewConstantBingos(db);
            const { data: firstPass, error: firstPassError } = await db
                .from("profiles")
                .select("main_user_bingo_id")
                .eq("id", userId)
                .single();
            if (firstPassError) throw firstPassError;
            assertEquals(firstPass.main_user_bingo_id !== null, true);

            await renewConstantBingos(db);
            const { data: secondPass, error: secondPassError } = await db
                .from("profiles")
                .select("main_user_bingo_id")
                .eq("id", userId)
                .single();
            if (secondPassError) throw secondPassError;
            assertEquals(
                secondPass.main_user_bingo_id,
                firstPass.main_user_bingo_id,
            );
        } finally {
            await cleanupTemplates(db, userId, [oldTemplateId, newTemplateId]);
        }
    }),
);
