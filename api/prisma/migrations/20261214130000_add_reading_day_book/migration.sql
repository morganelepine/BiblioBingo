-- The last book whose page was noted that day, copied: the library row can
-- go away once the book is placed on a grid.
ALTER TABLE "reading_days" ADD COLUMN "book_title" TEXT;
ALTER TABLE "reading_days" ADD COLUMN "cover_url" TEXT;
