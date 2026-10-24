import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
    playFlashbackCard,
    PlayFlashbackCardError,
} from "./playFlashbackCard.ts";
import {
    createTestCell,
    createTestUser,
    getThemeIdForCategory,
    withTestUser,
} from "./testSupport.ts";

const POSITION = 0;

async function createGrid(
    db: SupabaseClient,
    userId: string,
    options: { validFrom?: string; validUntil?: string } = {},
): Promise<{ userBingoId: string; themeId: string; cleanup: () => Promise<void> }> {
    const themeId = await getThemeIdForCategory(db, "reading");
    const { data: template, error: templateError } = await db
        .from("bingo_templates")
        .insert({
            title: `test-flashback-${crypto.randomUUID()}`,
            grid_size: 3,
            kind: "thematic",
            valid_from: options.validFrom ?? "2900-01-01",
            valid_until: options.validUntil ?? "2999-12-31",
        })
        .select("id")
        .single();
    if (templateError) throw templateError;

    const { error: templateCellError } = await db
        .from("bingo_template_cells")
        .insert({ template_id: template.id, position: POSITION, theme_id: themeId });
    if (templateCellError) throw templateCellError;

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
        themeId,
        cleanup: async () => {
            await db.from("user_bingos").delete().eq("id", bingo.id);
            await db.from("bingo_template_cells").delete().eq("template_id", template.id);
            await db.from("bingo_templates").delete().eq("id", template.id);
        },
    };
}

async function createReadBook(
    db: SupabaseClient,
    userId: string,
    readAt = "2020-06-15T12:00:00Z",
): Promise<string> {
    const { data, error } = await db
        .from("user_books")
        .insert({
            user_id: userId,
            status: "read",
            book_title: "Flashback book",
            book_author: "Author",
            read_at: readAt,
        })
        .select("id")
        .single();
    if (error) throw error;
    return data.id as string;
}

async function grantFlashbackCard(db: SupabaseClient, userId: string) {
    const { data: cardType, error: cardTypeError } = await db
        .from("cards")
        .select("id")
        .eq("code", "flashback")
        .single();
    if (cardTypeError) throw cardTypeError;

    const { error } = await db.from("user_cards").insert({
        user_id: userId,
        card_type_id: cardType.id,
    });
    if (error) throw error;
}

async function availableFlashbackCardCount(db: SupabaseClient, userId: string) {
    const { data, error } = await db
        .from("user_cards")
        .select("id, cards!inner(code)")
        .eq("user_id", userId)
        .eq("status", "available")
        .eq("cards.code", "flashback");
    if (error) throw error;
    return (data ?? []).length;
}

async function bookExists(db: SupabaseClient, userBookId: string) {
    const { data, error } = await db
        .from("user_books")
        .select("id")
        .eq("id", userBookId)
        .maybeSingle();
    if (error) throw error;
    return data !== null;
}

Deno.test("places a book read outside the grid's dates, and consumes the card", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId);
        const userBookId = await createReadBook(db, userId);
        await grantFlashbackCard(db, userId);
        try {
            const cellId = await playFlashbackCard(db, userId, {
                userBookId,
                userBingoId: grid.userBingoId,
                position: POSITION,
            });

            const { data: cell, error } = await db
                .from("user_bingo_cells")
                .select("completed, book_title, book_author, read_at, theme_id")
                .eq("id", cellId)
                .single();
            if (error) throw error;
            assertEquals(cell.completed, true);
            assertEquals(cell.book_title, "Flashback book");
            assertEquals(cell.book_author, "Author");
            assertEquals(cell.theme_id, grid.themeId);
            assertEquals(await bookExists(db, userBookId), false);
            assertEquals(await availableFlashbackCardCount(db, userId), 0);

            const { data: spentCard, error: cardError } = await db
                .from("user_cards")
                .select("status, used_on_user_bingo_cell_id")
                .eq("user_id", userId)
                .single();
            if (cardError) throw cardError;
            assertEquals(spentCard.status, "used");
            assertEquals(spentCard.used_on_user_bingo_cell_id, cellId);
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("completes an existing empty case holding a suggestion", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId);
        const cellId = await createTestCell(db, grid.userBingoId, grid.themeId, POSITION);
        const userBookId = await createReadBook(db, userId);
        await grantFlashbackCard(db, userId);
        try {
            assertEquals(
                await playFlashbackCard(db, userId, {
                    userBookId,
                    userBingoId: grid.userBingoId,
                    position: POSITION,
                }),
                cellId,
            );
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects a book read within the grid's dates", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId, { validFrom: "2000-01-01" });
        const userBookId = await createReadBook(db, userId);
        await grantFlashbackCard(db, userId);
        try {
            await assertRejects(
                () =>
                    playFlashbackCard(db, userId, {
                        userBookId,
                        userBingoId: grid.userBingoId,
                        position: POSITION,
                    }),
                PlayFlashbackCardError,
            );
            assertEquals(await availableFlashbackCardCount(db, userId), 1);
            assertEquals(await bookExists(db, userBookId), true);
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects an expired grid", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId, {
            validFrom: "2000-01-01",
            validUntil: "2000-12-31",
        });
        const userBookId = await createReadBook(db, userId);
        await grantFlashbackCard(db, userId);
        try {
            await assertRejects(
                () =>
                    playFlashbackCard(db, userId, {
                        userBookId,
                        userBingoId: grid.userBingoId,
                        position: POSITION,
                    }),
                PlayFlashbackCardError,
            );
            assertEquals(await availableFlashbackCardCount(db, userId), 1);
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects a case already completed", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId);
        await createTestCell(db, grid.userBingoId, grid.themeId, POSITION, {
            completed: true,
            bookTitle: "Already there",
        });
        const userBookId = await createReadBook(db, userId);
        await grantFlashbackCard(db, userId);
        try {
            await assertRejects(
                () =>
                    playFlashbackCard(db, userId, {
                        userBookId,
                        userBingoId: grid.userBingoId,
                        position: POSITION,
                    }),
                PlayFlashbackCardError,
            );
            assertEquals(await availableFlashbackCardCount(db, userId), 1);
        } finally {
            await grid.cleanup();
        }
    }),
);

Deno.test("rejects another user's book", () =>
    withTestUser(async (db, userId) => {
        const owner = await createTestUser(db);
        const grid = await createGrid(db, userId);
        const userBookId = await createReadBook(db, owner.userId);
        await grantFlashbackCard(db, userId);
        try {
            await assertRejects(
                () =>
                    playFlashbackCard(db, userId, {
                        userBookId,
                        userBingoId: grid.userBingoId,
                        position: POSITION,
                    }),
                PlayFlashbackCardError,
            );
            assertEquals(await bookExists(db, userBookId), true);
        } finally {
            await grid.cleanup();
            await owner.cleanup();
        }
    }),
);

Deno.test("rejects playing with no flashback card available", () =>
    withTestUser(async (db, userId) => {
        const grid = await createGrid(db, userId);
        const userBookId = await createReadBook(db, userId);
        try {
            await assertRejects(
                () =>
                    playFlashbackCard(db, userId, {
                        userBookId,
                        userBingoId: grid.userBingoId,
                        position: POSITION,
                    }),
                PlayFlashbackCardError,
            );
            assertEquals(await bookExists(db, userBookId), true);
        } finally {
            await grid.cleanup();
        }
    }),
);
