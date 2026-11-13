import { z } from "zod";

const optionalText = (max: number) =>
    z.string().trim().max(max).nullish().transform((value) => value || null);

// A book as the user logs it, on a cell or in their library.
// Same limits as the database CHECKs where there is one (rating, note).
export const bookFields = {
    book_title: z.string().trim().min(1).max(300),
    book_author: optionalText(300),
    book_rating: z.number().min(1).max(5).multipleOf(0.5).nullish(),
    book_note: optionalText(500),
    cover_url: z.url().max(2000).nullish(),
    read_at: z.iso.datetime({ offset: true }).pipe(z.coerce.date()).nullish(),
};

export const uuidParam = z.object({ id: z.uuid() });
