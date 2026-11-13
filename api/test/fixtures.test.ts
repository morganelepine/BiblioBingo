import { describe, expect, it } from "vitest";
import { prisma } from "../src/db/prisma.js";
import {
    cleanupFixtures,
    createSignedInUser,
    createTestBadge,
    createTestBingo,
    createTestCell,
    createTestTheme,
    ensureCardCatalogue,
} from "./fixtures.js";

describe("fixtures", () => {
    it("signs the user in", async () => {
        const user = await createSignedInUser();
        const res = await user.agent.get("/api/auth/get-session").expect(200);
        expect(res.body.user.id).toBe(user.id);
    });

    it("keeps the main grid and the profile consistent", async () => {
        const user = await createSignedInUser();
        const { userBingoId } = await createTestBingo(user.id, { isMain: true });
        const profile = await prisma.profile.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile.main_user_bingo_id).toBe(userBingoId);
    });

    it("is idempotent for the card catalogue", async () => {
        const first = await ensureCardCatalogue();
        const second = await ensureCardCatalogue();
        expect(second).toEqual(first);
        expect(Object.keys(first).sort()).toEqual(
            ["flashback", "grid", "joker", "late", "reco", "swap"],
        );
    });

    it("deletes everything it created", async () => {
        const user = await createSignedInUser();
        const themeId = await createTestTheme();
        const { userBingoId, templateId } = await createTestBingo(user.id);
        await createTestCell(userBingoId, themeId, 0, { completed: true });
        const badge = await createTestBadge({ metric: "books_read_count", threshold: 1 });

        await cleanupFixtures();

        expect(await prisma.user.count({ where: { id: user.id } })).toBe(0);
        expect(await prisma.bingoTemplate.count({ where: { id: templateId } })).toBe(0);
        expect(await prisma.theme.count({ where: { id: themeId } })).toBe(0);
        expect(await prisma.badge.count({ where: { id: badge.id } })).toBe(0);
    });
});
