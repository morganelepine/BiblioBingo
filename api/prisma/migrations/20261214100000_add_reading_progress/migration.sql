-- How far into the book in progress the reader is, out of how many pages.
ALTER TABLE "user_books" ADD COLUMN "current_page" SMALLINT;
ALTER TABLE "user_books" ADD COLUMN "page_total" SMALLINT;

ALTER TABLE "user_books" ADD CONSTRAINT "user_books_current_page_check" CHECK ("current_page" >= 0);
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_page_total_check" CHECK ("page_total" >= 1);
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_progress_check" CHECK ("current_page" <= "page_total");
-- A read book is done: no page in progress.
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_read_progress_check" CHECK ("status" <> 'read' OR "current_page" IS NULL);
