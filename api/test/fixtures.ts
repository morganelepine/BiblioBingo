import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { CARD_CODES, type CardCode } from "../src/lib/cardCodes.js";
import type {
    BingoTemplateKind,
    Prisma,
    ThemeCategory,
} from "../src/generated/prisma/client.js";
import { PASSWORD, signIn } from "./support.js";

// Port of supabase/functions/_shared/testSupport.ts. Every row created here is
// deleted after each test by cleanupFixtures (registered in test/setupFixtures.ts),
// so fixtures belong in the test itself, not in beforeAll.
// The test database has no seeded catalogue: themes, templates and badges are
// created per test; cards, looked up by code, by ensureCardCatalogue.

const created = {
    users: [] as string[],
    templates: [] as string[],
    themes: [] as string[],
    badges: [] as string[],
    works: [] as string[],
    authors: [] as string[],
    genres: [] as string[],
};

// Rows created through the API under test rather than by a fixture.
export function trackForCleanup(
    kind: "templates" | "themes" | "works" | "authors",
    id: string,
): void {
    created[kind].push(id);
}

// Users first: their cascade removes the grids that block template deletion
// (ON DELETE RESTRICT), then templates, which block their themes. Same for the
// cells that block their books, which block their work.
// Skips empty lists: most tests create few kinds of rows, and each query is a round trip.
export async function cleanupFixtures(): Promise<void> {
    const ids = (list: string[]) => ({ where: { id: { in: list.splice(0) } } });
    if (created.users.length) await prisma.user.deleteMany(ids(created.users));
    if (created.works.length) {
        const workIds = created.works.splice(0);
        await prisma.book.deleteMany({ where: { work_id: { in: workIds } } });
        await prisma.work.deleteMany({ where: { id: { in: workIds } } });
    }
    if (created.authors.length)
        await prisma.author.deleteMany(ids(created.authors));
    if (created.templates.length)
        await prisma.bingoTemplate.deleteMany(ids(created.templates));
    if (created.themes.length)
        await prisma.theme.deleteMany(ids(created.themes));
    if (created.badges.length)
        await prisma.badge.deleteMany(ids(created.badges));
    if (created.genres.length)
        await prisma.genre.deleteMany(ids(created.genres));
}

// A user and a bare profile, as the Supabase trigger used to create them
// (no main grid). `profile: false` leaves the profile to the code under test.
export async function createTestUser(
    options: { profile?: boolean; username?: string } = {},
): Promise<{ id: string; email: string }> {
    const id = randomUUID();
    const email = `test-${id}@example.com`;
    await prisma.user.create({
        data: { id, email, name: "", emailVerified: true },
    });
    created.users.push(id);
    if (options.profile ?? true) {
        await prisma.profile.create({
            data: { id, username: options.username },
        });
    }
    return { id, email };
}

// Hashing is deliberately slow: done once for every signed-in test user.
let passwordHash: Promise<string> | undefined;

// A user with a password, already signed in: `agent` sends the session cookie.
export async function createSignedInUser(
    options: { username?: string } = {},
): Promise<{
    id: string;
    agent: ReturnType<typeof request.agent>;
}> {
    const user = await createTestUser(options);
    passwordHash ??= hashPassword(PASSWORD);
    await prisma.account.create({
        data: {
            id: randomUUID(),
            accountId: user.id,
            providerId: "credential",
            userId: user.id,
            password: await passwordHash,
        },
    });
    const agent = request.agent(app);
    await signIn(user.email, PASSWORD, agent).expect(200);
    return { id: user.id, agent };
}

export async function createTestTheme(
    category: ThemeCategory = "genre",
    data: Partial<Prisma.ThemeCreateInput> = {},
): Promise<string> {
    const theme = await prisma.theme.create({
        data: { label: `[test] ${randomUUID()}`, category, ...data },
    });
    created.themes.push(theme.id);
    return theme.id;
}

const DAY = 24 * 60 * 60 * 1000;

export async function createTestTemplate(
    options: {
        kind?: BingoTemplateKind;
        gridSize?: number;
        validFrom?: Date;
        validUntil?: Date;
        // Template cells, by position.
        themeIds?: string[];
    } = {},
): Promise<{ id: string; title: string }> {
    const template = await prisma.bingoTemplate.create({
        data: {
            title: `[test] ${randomUUID()}`,
            kind: options.kind ?? "constant",
            grid_size: options.gridSize ?? 12,
            valid_from: options.validFrom ?? new Date(Date.now() - 30 * DAY),
            valid_until: options.validUntil ?? new Date(Date.now() + 300 * DAY),
            cells: {
                create: (options.themeIds ?? []).map((theme_id, position) => ({
                    position,
                    theme_id,
                })),
            },
        },
        select: { id: true, title: true },
    });
    created.templates.push(template.id);
    return template;
}

// A grid on its own new template (or `templateId`'s).
// `isMain` makes it the profile's main grid.
export async function createTestBingo(
    userId: string,
    options: {
        gridSize?: number;
        isMain?: boolean;
        createdAt?: Date;
        kind?: BingoTemplateKind;
        templateId?: string;
    } = {},
): Promise<{ userBingoId: string; templateId: string }> {
    const gridSize = options.gridSize ?? 12;
    const templateId =
        options.templateId ??
        (await createTestTemplate({ kind: options.kind, gridSize })).id;

    const bingo = await prisma.userBingo.create({
        data: {
            user_id: userId,
            template_id: templateId,
            title: `[test] ${randomUUID()}`,
            grid_size: gridSize,
            created_at: options.createdAt,
        },
        select: { id: true },
    });
    if (options.isMain) {
        await prisma.profile.update({
            where: { id: userId },
            data: { main_user_bingo_id: bingo.id, main_grid_size: gridSize },
        });
    }
    return { userBingoId: bingo.id, templateId };
}

// A grid on its own template, with one new theme per position.
export async function createTestGrid(
    userId: string,
    options: { positions?: number; validUntil?: Date; validFrom?: Date } = {},
): Promise<{ bingoId: string; themeIds: string[] }> {
    const themeIds = await Promise.all(
        Array.from({ length: options.positions ?? 3 }, () => createTestTheme()),
    );
    const template = await createTestTemplate({
        themeIds,
        validFrom: options.validFrom,
        validUntil: options.validUntil,
    });
    const { userBingoId } = await createTestBingo(userId, {
        templateId: template.id,
    });
    return { bingoId: userBingoId, themeIds };
}

export async function createTestCell(
    userBingoId: string,
    themeId: string,
    position: number,
    data: Partial<Prisma.UserBingoCellUncheckedCreateInput> = {},
): Promise<string> {
    const cell = await prisma.userBingoCell.create({
        data: {
            user_bingo_id: userBingoId,
            theme_id: themeId,
            position,
            ...data,
        },
        select: { id: true },
    });
    return cell.id;
}

// Deleted with either user (cascade through their profile).
export async function createTestFriendship(
    requesterId: string,
    addresseeId: string,
    status: "pending" | "accepted" = "accepted",
): Promise<string> {
    const friendship = await prisma.friendship.create({
        data: { requester_id: requesterId, addressee_id: addresseeId, status },
        select: { id: true },
    });
    return friendship.id;
}

// A disposable badge, for criteria the real catalogue makes impractical to reach.
export async function createTestBadge(
    criteria: Prisma.InputJsonValue,
): Promise<{ id: string; code: string }> {
    const code = `test-badge-${randomUUID()}`;
    const badge = await prisma.badge.create({
        data: { code, label: code, description: code, criteria },
        select: { id: true, code: true },
    });
    created.badges.push(badge.id);
    return badge;
}

// Services find card types by code, so these rows are shared and never deleted.
export async function ensureCardCatalogue(): Promise<Record<CardCode, string>> {
    await prisma.card.createMany({
        data: CARD_CODES.map((code) => ({
            code,
            label: code,
            description: code,
            coming_soon: code === "swap",
        })),
        skipDuplicates: true,
    });
    const cards = await prisma.card.findMany({
        where: { code: { in: [...CARD_CODES] } },
        select: { id: true, code: true },
    });
    return Object.fromEntries(
        cards.map((card) => [card.code, card.id]),
    ) as Record<CardCode, string>;
}

// An available card of this type, as if granted by hand.
export async function giveTestCard(userId: string, code: CardCode) {
    const cards = await ensureCardCatalogue();
    return prisma.userCard.create({
        data: { user_id: userId, card_type_id: cards[code] },
    });
}

export async function createTestAuthor(data: {
    name: string;
    ol_key?: string;
    bnf_ark?: string;
    birth_year?: number;
}): Promise<string> {
    const author = await prisma.author.create({
        data,
        select: { id: true },
    });
    created.authors.push(author.id);
    return author.id;
}

// A genre given to `workIds` by hand; removing it removes their links.
export async function createTestGenre(
    label: string,
    workIds: string[] = [],
): Promise<string> {
    const genre = await prisma.genre.create({
        data: { code: `test-${randomUUID()}`, label, position: 0 },
        select: { id: true },
    });
    created.genres.push(genre.id);
    await prisma.workGenre.createMany({
        data: workIds.map((work_id) => ({ work_id, genre_id: genre.id })),
    });
    return genre.id;
}

// A catalogue work with its editions, the first one as default.
export async function createTestWork(editions = 1): Promise<{
    workId: string;
    bookIds: string[];
}> {
    const work = await prisma.work.create({
        data: { title: `[test] ${randomUUID()}`, description: "Résumé" },
        select: { id: true },
    });
    created.works.push(work.id);
    const bookIds: string[] = [];
    for (let i = 0; i < editions; i++) {
        const book = await prisma.book.create({
            data: { work_id: work.id, title: "Édition", source: "manual" },
            select: { id: true },
        });
        bookIds.push(book.id);
    }
    await prisma.work.update({
        where: { id: work.id },
        data: { default_book_id: bookIds[0] ?? null },
    });
    return { workId: work.id, bookIds };
}
