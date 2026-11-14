import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    createSignedInUser,
    createTestCell,
    createTestFriendship,
    createTestGrid,
    createTestTemplate,
    createTestUser,
    giveTestCard,
} from "./fixtures.js";

describe("DELETE /me", () => {
    it("refuses a signed-out request", async () => {
        await request(app).delete("/me").expect(401);
    });

    it("deletes the account and everything tied to it", async () => {
        const user = await createSignedInUser({ username: `parti-${randomUUID().slice(0, 8)}` });
        const friend = await createTestUser();
        const { bingoId, themeIds } = await createTestGrid(user.id);
        await createTestCell(bingoId, themeIds[0]!, 0, { completed: true, book_title: "Lu" });
        await prisma.userBook.create({ data: { user_id: user.id, status: "idea", book_title: "Idée" } });
        await giveTestCard(user.id, "joker");
        await createTestFriendship(friend.id, user.id);
        const authored = await createTestTemplate();
        await prisma.bingoTemplate.update({ where: { id: authored.id }, data: { created_by: user.id } });
        await prisma.verification.create({
            data: {
                id: randomUUID(),
                identifier: `reset-password:${randomUUID()}`,
                value: user.id,
                expiresAt: new Date(Date.now() + 3600_000),
            },
        });
        await prisma.rateLimit.create({
            data: { id: randomUUID(), key: `api:profile-search:${user.id}`, count: 1, lastRequest: 0n },
        });

        await user.agent.delete("/me").expect(204);

        const byUser = { where: { user_id: user.id } };
        expect(
            await Promise.all([
                prisma.user.count({ where: { id: user.id } }),
                prisma.session.count({ where: { userId: user.id } }),
                prisma.account.count({ where: { userId: user.id } }),
                prisma.profile.count({ where: { id: user.id } }),
                prisma.userBingo.count(byUser),
                prisma.userBingoCell.count({ where: { user_bingo_id: bingoId } }),
                prisma.userBook.count(byUser),
                prisma.userCard.count(byUser),
                prisma.userBadge.count(byUser),
                prisma.friendship.count({ where: { OR: [{ requester_id: user.id }, { addressee_id: user.id }] } }),
                prisma.verification.count({ where: { value: user.id } }),
                prisma.rateLimit.count({ where: { key: { endsWith: user.id } } }),
            ]),
        ).toEqual(Array(12).fill(0));
        expect(await prisma.bingoTemplate.findUnique({ where: { id: authored.id } })).toMatchObject({
            created_by: null,
        });
        expect(await prisma.profile.count({ where: { id: friend.id } })).toBe(1);
        await user.agent.get("/me").expect(401);
    });
});

describe("admin routes", () => {
    async function createAdmin() {
        const admin = await createSignedInUser();
        await prisma.profile.update({ where: { id: admin.id }, data: { is_admin: true } });
        return admin;
    }

    it.each([
        ["get", "/admin/completed-books"],
        ["patch", `/admin/cells/${randomUUID()}/book`],
    ] as const)("%s %s refuses a signed-out user, then a non-admin", async (method, path) => {
        await request(app)[method](path).expect(401);
        const user = await createSignedInUser();
        await user.agent[method](path).send({ book_title: "x" }).expect(403);
    });

    it("lists every logged book, newest read first, with who logged it", async () => {
        const admin = await createAdmin();
        const reader = await createTestUser({ username: `lectrice-${randomUUID().slice(0, 8)}` });
        const { bingoId, themeIds } = await createTestGrid(reader.id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Lu",
            book_author: "Autrice",
            book_rating: 4.5,
            read_at: new Date("2099-01-01T00:00:00Z"),
        });
        await createTestCell(bingoId, themeIds[1]!, 1, { completed: true, completion_source: "joker" });
        await createTestCell(bingoId, themeIds[2]!, 2, { suggested_book_title: "Idée" });

        const res = await admin.agent.get("/admin/completed-books").expect(200);

        const theme = await prisma.theme.findUniqueOrThrow({ where: { id: themeIds[0]! } });
        const bingo = await prisma.userBingo.findUniqueOrThrow({
            where: { id: bingoId },
            include: { template: true },
        });
        expect(res.body[0]).toEqual({
            id: cellId,
            book_title: "Lu",
            book_author: "Autrice",
            book_rating: 4.5,
            read_at: "2099-01-01T00:00:00.000Z",
            username: expect.stringMatching(/^lectrice-/),
            theme_id: theme.id,
            theme_title: theme.label,
            theme_type: theme.category,
            grid_id: bingo.template.id,
            grid_title: bingo.template.title,
        });
        const ids = res.body.map((book: { id: string }) => book.id);
        expect(ids.filter((id: string) => id === cellId)).toHaveLength(1);
        expect(res.body.every((book: { book_title: string | null }) => book.book_title)).toBe(true);
    });

    it("corrects a logged book's title and author, nothing else", async () => {
        const admin = await createAdmin();
        const { bingoId, themeIds } = await createTestGrid((await createTestUser()).id);
        const cellId = await createTestCell(bingoId, themeIds[0]!, 0, {
            completed: true,
            book_title: "Tirte",
            book_note: "Privé",
        });
        const suggestion = await createTestCell(bingoId, themeIds[1]!, 1, { suggested_book_title: "Idée" });

        await admin.agent
            .patch(`/admin/cells/${cellId}/book`)
            .send({ book_title: "Titre", book_author: "Autrice" })
            .expect(204);
        await admin.agent.patch(`/admin/cells/${cellId}/book`).send({ book_title: "x", book_note: "" }).expect(400);
        await admin.agent.patch(`/admin/cells/${suggestion}/book`).send({ book_title: "x" }).expect(404);

        expect(await prisma.userBingoCell.findUniqueOrThrow({ where: { id: cellId } })).toMatchObject({
            book_title: "Titre",
            book_author: "Autrice",
            book_note: "Privé",
        });
    });
});
