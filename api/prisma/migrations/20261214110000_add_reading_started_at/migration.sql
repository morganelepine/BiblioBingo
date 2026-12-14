-- When the reader started the book; kept once read.
ALTER TABLE "user_books" ADD COLUMN "started_at" TIMESTAMPTZ(6);

-- Books already in progress: their last change is when they were started.
UPDATE "user_books" SET "started_at" = "updated_at" WHERE "status" = 'reading';
