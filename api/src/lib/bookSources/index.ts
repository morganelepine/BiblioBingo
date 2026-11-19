import { bnf } from "./bnf.js";
import { googleBooks } from "./googleBooks.js";
import { openLibrary } from "./openLibrary.js";
import type { BookSources } from "./types.js";

export const bookSources: BookSources = {
    bnf,
    open_library: openLibrary,
    google_books: googleBooks,
};

export type * from "./types.js";
