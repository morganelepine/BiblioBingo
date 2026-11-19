-- Sudoc won't be used as a book source.
-- The CHECK compares "source" to an enum literal: it must not survive the type swap.
ALTER TABLE "books" DROP CONSTRAINT "books_source_id_check";

CREATE TYPE "book_source_new" AS ENUM ('bnf', 'google_books', 'open_library', 'manual');
ALTER TABLE "works" ALTER COLUMN "description_source" TYPE "book_source_new" USING ("description_source"::text::"book_source_new");
ALTER TABLE "books" ALTER COLUMN "source" TYPE "book_source_new" USING ("source"::text::"book_source_new");
ALTER TYPE "book_source" RENAME TO "book_source_old";
ALTER TYPE "book_source_new" RENAME TO "book_source";
DROP TYPE "book_source_old";

ALTER TABLE "books" ADD CONSTRAINT "books_source_id_check" CHECK ("source" = 'manual' OR "source_id" IS NOT NULL);
