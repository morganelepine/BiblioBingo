import type { Db } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { workEntry, workEntrySelect } from "./bookCatalogue.js";
import { getWorkReadingTime } from "./readingSessions.js";
import { readingsOf, workIdOf } from "./workReview.js";

const AUTHOR_WORKS_PAGE = 20;
const THEME_BOOKS = 10;

// A work's page: summary, genres, authors and the editions already in the catalogue.
export async function getWork(db: Db, workId: string) {
    const work = await db.work.findUnique({
        where: { id: workId },
        select: {
            id: true,
            title: true,
            original_title: true,
            description: true,
            description_source: true,
            first_published_year: true,
            default_book_id: true,
            authors: {
                orderBy: { position: "asc" },
                select: { author: { select: { id: true, name: true } } },
            },
            genres: {
                orderBy: { genre: { position: "asc" } },
                select: { genre: { select: { code: true, label: true } } },
            },
            editions: {
                orderBy: [{ published_year: { sort: "desc", nulls: "last" } }],
                select: {
                    id: true,
                    isbn13: true,
                    title: true,
                    subtitle: true,
                    publisher: true,
                    collection: true,
                    format: true,
                    page_count: true,
                    language: true,
                    published_year: true,
                    cover_url: true,
                },
            },
        },
    });
    if (!work) throw new HttpError(404, "Not found");
    const { authors, genres, ...rest } = work;
    return {
        ...rest,
        authors: authors.map(({ author }) => author),
        genres: genres.map(({ genre }) => genre),
    };
}

// The page of the work behind an edition, with the caller's readings of any
// of its editions and what readers think of it overall.
export async function getBookPage(db: Db, userId: string, bookId: string) {
    const workId = await workIdOf(db, bookId);
    if (!workId) throw new HttpError(404, "Not found");
    const reading = {
        id: true,
        book_id: true,
        book_rating: true,
        book_note: true,
        read_at: true,
    } as const;

    const [work, cells, userBooks, communities, readingTime] = await Promise.all([
        getWork(db, workId),
        db.userBingoCell.findMany({
            where: readingsOf(userId, workId).cells,
            orderBy: { read_at: { sort: "desc", nulls: "last" } },
            select: {
                ...reading,
                started_at: true,
                user_bingo: { select: { id: true, title: true } },
                theme: { select: { label: true } },
            },
        }),
        db.userBook.findMany({
            // Ideas included: the page lists them too.
            where: { book: { work_id: workId }, user_id: userId },
            orderBy: { read_at: { sort: "desc", nulls: "last" } },
            select: {
                ...reading,
                status: true,
                current_page: true,
                page_total: true,
                started_at: true,
                book: { select: { page_count: true } },
            },
        }),
        communitiesOf(db, [workId]),
        getWorkReadingTime(db, userId, workId),
    ]);

    return {
        ...work,
        book_id: bookId,
        my_cells: cells.map(({ user_bingo, theme, ...cell }) => ({
            ...cell,
            user_bingo_id: user_bingo.id,
            user_bingo_title: user_bingo.title,
            theme_label: theme.label,
        })),
        my_user_books: userBooks,
        my_reading_time: readingTime,
        community: communities.get(workId) ?? NO_COMMUNITY,
    };
}

type Community = {
    readers: number;
    ratings: number;
    average_rating: number | null;
};

const NO_COMMUNITY: Community = { readers: 0, ratings: 0, average_rating: null };

// One reader per user, however many grids or editions they logged the work on.
async function communitiesOf(
    db: Db,
    workIds: string[],
): Promise<Map<string, Community>> {
    const rows = await db.$queryRaw<({ work_id: string } & Community)[]>`
        WITH readings AS (
            SELECT e.work_id, b.user_id, c.book_rating
            FROM user_bingo_cells c
            JOIN user_bingos b ON b.id = c.user_bingo_id
            JOIN books e ON e.id = c.book_id
            WHERE e.work_id = ANY(${workIds}::uuid[]) AND c.completed
            UNION ALL
            SELECT e.work_id, u.user_id, u.book_rating
            FROM user_books u
            JOIN books e ON e.id = u.book_id
            WHERE e.work_id = ANY(${workIds}::uuid[]) AND u.status = 'read'
        ),
        readers AS (
            SELECT work_id, user_id, avg(book_rating) AS rating
            FROM readings GROUP BY work_id, user_id
        )
        SELECT work_id,
               count(*)::int AS readers,
               count(rating)::int AS ratings,
               round(avg(rating), 1)::float AS average_rating
        FROM readers
        GROUP BY work_id`;
    return new Map(
        rows.map(({ work_id, ...community }) => [work_id, community]),
    );
}

// What other readers logged for a theme or pinned on its empty cells as an idea,
// on any grid: most read first, then the ideas nobody has read for it yet.
// Anonymous: neither who picked it nor their private notes.
export async function getThemeBooks(db: Db, userId: string, themeId: string) {
    const rows = await db.$queryRaw<{ work_id: string; is_read: boolean }[]>`
        SELECT e.work_id, bool_or(c.completed) AS is_read
        FROM user_bingo_cells c
        JOIN user_bingos b ON b.id = c.user_bingo_id
        JOIN books e ON e.id =
            CASE WHEN c.completed THEN c.book_id ELSE c.suggested_book_id END
        JOIN works w ON w.id = e.work_id
        WHERE c.theme_id = ${themeId}::uuid
          AND b.user_id <> ${userId}::uuid
          AND w.default_book_id IS NOT NULL
        GROUP BY e.work_id
        ORDER BY count(DISTINCT b.user_id) FILTER (WHERE c.completed) DESC,
                 avg(c.book_rating) FILTER (WHERE c.completed) DESC NULLS LAST,
                 count(DISTINCT b.user_id) DESC,
                 e.work_id
        LIMIT ${THEME_BOOKS}`;
    if (!rows.length) return [];

    const workIds = rows.map((row) => row.work_id);
    const [works, communities] = await Promise.all([
        db.work.findMany({
            where: { id: { in: workIds } },
            select: workEntrySelect,
        }),
        communitiesOf(db, workIds),
    ]);
    const byId = new Map(works.map((work) => [work.id, work]));
    return rows.flatMap(({ work_id: id, is_read }) => {
        const work = byId.get(id);
        if (!work) return [];
        const { average_rating } = communities.get(id) ?? NO_COMMUNITY;
        return [{ ...workEntry(work), average_rating, is_read }];
    });
}

// An author's page, with their works in the catalogue, oldest first, paginated.
export async function getAuthor(db: Db, authorId: string, page: number) {
    const author = await db.author.findUnique({
        where: { id: authorId },
        select: {
            id: true,
            name: true,
            bio: true,
            photo_url: true,
            birth_year: true,
            death_year: true,
            _count: { select: { works: true } },
        },
    });
    if (!author) throw new HttpError(404, "Not found");

    const links = await db.workAuthor.findMany({
        where: { author_id: authorId },
        orderBy: [
            { work: { first_published_year: { sort: "asc", nulls: "last" } } },
            { work: { title: "asc" } },
        ],
        skip: page * AUTHOR_WORKS_PAGE,
        take: AUTHOR_WORKS_PAGE,
        select: {
            work: {
                select: {
                    id: true,
                    title: true,
                    first_published_year: true,
                    default_book_id: true,
                    default_book: { select: { cover_url: true } },
                },
            },
        },
    });
    const { _count, ...rest } = author;
    return {
        ...rest,
        works: links.map(({ work: { default_book, ...work } }) => ({
            ...work,
            cover_url: default_book?.cover_url ?? null,
        })),
        total_works: _count.works,
        has_more: (page + 1) * AUTHOR_WORKS_PAGE < _count.works,
    };
}
