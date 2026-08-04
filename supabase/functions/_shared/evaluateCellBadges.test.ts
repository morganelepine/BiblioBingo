import { assertEquals } from "jsr:@std/assert@1";
import { evaluateCellBadges } from "./evaluateCellBadges.ts";
import {
    createTestBingo,
    createTestCell,
    createTestUser,
    getThemeIdForCategory,
    insertBadge,
    withTestUser,
} from "./testSupport.ts";

Deno.test("awards nothing when the cell belongs to a different user", () =>
    withTestUser(async (db, userId) => {
        const owner = await createTestUser(db);
        try {
            const themeId = await getThemeIdForCategory(db, "reading");
            const bingo = await createTestBingo(db, owner.userId);
            try {
                const cellId = await createTestCell(
                    db,
                    bingo.userBingoId,
                    themeId,
                    0,
                    {
                        completed: true,
                        bookTitle: "Dune",
                    },
                );
                const result = await evaluateCellBadges(db, cellId, userId);
                assertEquals(result, []);
            } finally {
                await bingo.cleanup();
            }
        } finally {
            await owner.cleanup();
        }
    }),
);

Deno.test("awards premiere-page on the first completed book", () =>
    withTestUser(async (db, userId) => {
        const themeId = await getThemeIdForCategory(db, "reading");
        const bingo = await createTestBingo(db, userId);
        try {
            const cellId = await createTestCell(
                db,
                bingo.userBingoId,
                themeId,
                0,
                {
                    completed: true,
                    bookTitle: "Dune",
                },
            );
            const result = await evaluateCellBadges(db, cellId, userId);
            assertEquals(
                result.some((b) => b.code === "premiere-page"),
                true,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);

Deno.test(
    "awards cover/title theme badges based on category-specific completions",
    () =>
        withTestUser(async (db, userId) => {
            const coverBadge = await insertBadge(db, {
                metric: "cover_theme_completions",
                threshold: 1,
            });
            const titleBadge = await insertBadge(db, {
                metric: "title_theme_completions",
                threshold: 1,
            });
            try {
                const coverThemeId = await getThemeIdForCategory(db, "cover");
                const titleThemeId = await getThemeIdForCategory(db, "title");
                const bingo = await createTestBingo(db, userId, {
                    gridSize: 3,
                });
                try {
                    const coverCellId = await createTestCell(
                        db,
                        bingo.userBingoId,
                        coverThemeId,
                        0,
                        {
                            completed: true,
                            bookTitle: "Dune",
                        },
                    );
                    await createTestCell(
                        db,
                        bingo.userBingoId,
                        titleThemeId,
                        1,
                        {
                            completed: true,
                            bookTitle: "1984",
                        },
                    );

                    const result = await evaluateCellBadges(
                        db,
                        coverCellId,
                        userId,
                    );
                    assertEquals(
                        result.some((b) => b.id === coverBadge.badgeId),
                        true,
                    );
                    assertEquals(
                        result.some((b) => b.id === titleBadge.badgeId),
                        true,
                    );
                } finally {
                    await bingo.cleanup();
                }
            } finally {
                await coverBadge.cleanup();
                await titleBadge.cleanup();
            }
        }),
);

Deno.test("awards cameleon only on the user's main grid", () =>
    withTestUser(async (db, userId) => {
        const categories = [
            "author",
            "title",
            "cover",
            "genre",
            "theme",
            "reading",
        ];
        const themeIds = await Promise.all(
            categories.map((category) => getThemeIdForCategory(db, category)),
        );

        const secondaryBingo = await createTestBingo(db, userId, {
            gridSize: 6,
            isMain: false,
        });
        try {
            let lastCellId = "";
            for (let i = 0; i < themeIds.length; i++) {
                lastCellId = await createTestCell(
                    db,
                    secondaryBingo.userBingoId,
                    themeIds[i],
                    i,
                    {
                        completed: true,
                        bookTitle: `Book ${i}`,
                    },
                );
            }
            const secondaryResult = await evaluateCellBadges(
                db,
                lastCellId,
                userId,
            );
            assertEquals(
                secondaryResult.some((b) => b.code === "cameleon"),
                false,
            );
        } finally {
            await secondaryBingo.cleanup();
        }

        const mainBingo = await createTestBingo(db, userId, {
            gridSize: 6,
            isMain: true,
        });
        try {
            let lastCellId = "";
            for (let i = 0; i < themeIds.length; i++) {
                lastCellId = await createTestCell(
                    db,
                    mainBingo.userBingoId,
                    themeIds[i],
                    i,
                    {
                        completed: true,
                        bookTitle: `Book ${i}`,
                    },
                );
            }
            const mainResult = await evaluateCellBadges(db, lastCellId, userId);
            assertEquals(
                mainResult.some((b) => b.code === "cameleon"),
                true,
            );
        } finally {
            await mainBingo.cleanup();
        }
    }),
);

Deno.test(
    "awards carnet-adresses after 12 distinct authors in the same grid",
    () =>
        withTestUser(async (db, userId) => {
            const themeId = await getThemeIdForCategory(db, "genre");
            const bingo = await createTestBingo(db, userId, { gridSize: 12 });
            try {
                let lastCellId = "";
                for (let i = 0; i < 12; i++) {
                    lastCellId = await createTestCell(
                        db,
                        bingo.userBingoId,
                        themeId,
                        i,
                        {
                            completed: true,
                            bookTitle: `Book ${i}`,
                            bookAuthor: `Author ${i}`,
                        },
                    );
                }
                const result = await evaluateCellBadges(db, lastCellId, userId);
                assertEquals(
                    result.some((b) => b.code === "carnet-adresses"),
                    true,
                );
            } finally {
                await bingo.cleanup();
            }
        }),
);

Deno.test("awards bingo once every cell in a grid is completed", () =>
    withTestUser(async (db, userId) => {
        const themeId = await getThemeIdForCategory(db, "genre");
        const bingo = await createTestBingo(db, userId, { gridSize: 3 });
        try {
            await createTestCell(db, bingo.userBingoId, themeId, 0, {
                completed: true,
                bookTitle: "Book 1",
            });
            await createTestCell(db, bingo.userBingoId, themeId, 1, {
                completed: true,
                bookTitle: "Book 2",
            });
            const lastCellId = await createTestCell(
                db,
                bingo.userBingoId,
                themeId,
                2,
                {
                    completed: true,
                    bookTitle: "Book 3",
                },
            );

            const result = await evaluateCellBadges(db, lastCellId, userId);
            assertEquals(
                result.some((b) => b.code === "bingo"),
                true,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);

Deno.test("does not re-award a badge already earned", () =>
    withTestUser(async (db, userId) => {
        const themeId = await getThemeIdForCategory(db, "reading");
        const bingo = await createTestBingo(db, userId);
        try {
            const cellId = await createTestCell(
                db,
                bingo.userBingoId,
                themeId,
                0,
                {
                    completed: true,
                    bookTitle: "Dune",
                },
            );
            await evaluateCellBadges(db, cellId, userId);
            const second = await evaluateCellBadges(db, cellId, userId);
            assertEquals(
                second.some((b) => b.code === "premiere-page"),
                false,
            );
        } finally {
            await bingo.cleanup();
        }
    }),
);
