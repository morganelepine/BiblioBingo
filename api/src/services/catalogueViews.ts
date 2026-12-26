import type { Db } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { getWorkReadingTime } from "./readingSessions.js";
import { readingsOf, workIdOf } from "./workReview.js";

const AUTHOR_WORKS_PAGE = 20;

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

    const [work, cells, userBooks, community, readingTime] = await Promise.all([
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
        communityOf(db, workId),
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
        community,
    };
}

// One reader per user, however many grids or editions they logged the work on.
async function communityOf(db: Db, workId: string) {
    const [row] = await db.$queryRaw<
        { readers: number; ratings: number; average: number | null }[]
    >`
        WITH readings AS (
            SELECT b.user_id, c.book_rating
            FROM user_bingo_cells c
            JOIN user_bingos b ON b.id = c.user_bingo_id
            JOIN books e ON e.id = c.book_id
            WHERE e.work_id = ${workId}::uuid AND c.completed
            UNION ALL
            SELECT u.user_id, u.book_rating
            FROM user_books u
            JOIN books e ON e.id = u.book_id
            WHERE e.work_id = ${workId}::uuid AND u.status = 'read'
        ),
        readers AS (
            SELECT user_id, avg(book_rating) AS rating FROM readings GROUP BY user_id
        )
        SELECT count(*)::int AS readers,
               count(rating)::int AS ratings,
               round(avg(rating), 1)::float AS average
        FROM readers`;
    const { readers = 0, ratings = 0, average = null } = row ?? {};
    return {
        readers,
        ratings,
        average_rating: average,
    };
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
