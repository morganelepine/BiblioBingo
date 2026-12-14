-- Pages read that day, from the page noted in the book in progress.
ALTER TABLE "reading_days" ADD COLUMN "pages" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "reading_days" ADD CONSTRAINT "reading_days_pages_check" CHECK ("pages" >= 0);

-- When the book on a cell was started, carried over from the library.
ALTER TABLE "user_bingo_cells" ADD COLUMN "started_at" TIMESTAMPTZ(6);
