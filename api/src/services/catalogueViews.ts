import type { Db } from "../db/prisma.js";
import { HttpError } from "../lib/httpError.js";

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
