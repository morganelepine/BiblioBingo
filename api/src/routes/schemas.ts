import { z } from "zod";
import { assertCurrentDay, assertPastDay, parseDay } from "../lib/day.js";

export const optionalText = (max: number) =>
    z
        .string()
        .trim()
        .max(max)
        .nullish()
        .transform((value) => value || null);

// Optional field stored as NULL when absent.
export const orNull = <T extends z.ZodType>(schema: T) =>
    schema.nullish().transform((value) => value ?? null);

// Hearts, by halves, as the database CHECKs allow.
export const bookRating = z.number().min(0.5).max(5).multipleOf(0.5);

export const readAt = z.iso.datetime({ offset: true }).pipe(z.coerce.date());

// The client's local date: the server can't know the reader's time zone.
export const localDay = z.iso.date().transform((day) => {
    const date = parseDay(day);
    assertCurrentDay(date);
    return date;
});

// A local date before today, for a reading logged afterwards.
export const pastDay = z.iso.date().transform((day) => {
    const date = parseDay(day);
    assertPastDay(date);
    return date;
});

// A book as the user logs it, on a cell or in their library.
// Same limits as the database CHECKs where there is one (rating, note).
export const bookFields = {
    // A catalogue edition: title, author and cover are then taken from it.
    book_id: z.uuid().nullish(),
    book_title: z.string().trim().min(1).max(300),
    book_author: optionalText(300),
    book_rating: bookRating.nullish(),
    book_note: optionalText(500),
    cover_url: z.url().max(2000).nullish(),
    read_at: readAt.nullish(),
};

export const uuidParam = z.object({ id: z.uuid() });

// Every grid size a published grid can have (same list as the database CHECK).
export const GRID_SIZES = [3, 6, 9, 12, 24, 26, 36, 48, 60] as const;
export const gridSize = z.union(GRID_SIZES.map((size) => z.literal(size)));

// A cell position: 0 up to the largest grid size (60) minus one.
export const cellPosition = z.coerce.number().int().min(0).max(59);

// Where to put a book: a position on one of the caller's grids.
export const cellTarget = z
    .object({ user_bingo_id: z.uuid(), position: cellPosition })
    .strict();
