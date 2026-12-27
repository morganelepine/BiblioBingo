-- A day can hold several books: one row per book, keyed by its own id.
ALTER TABLE "reading_days" DROP CONSTRAINT "reading_days_pkey";
ALTER TABLE "reading_days" ADD COLUMN "id" UUID NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE "reading_days" ADD CONSTRAINT "reading_days_pkey" PRIMARY KEY ("id");

ALTER TABLE "reading_days" ADD COLUMN "added_later" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "reading_days_user_day_book_key" ON "reading_days"("user_id", "day", "book_title");
-- NULL titles are distinct above: at most one bare check-in per day.
CREATE UNIQUE INDEX "reading_days_user_day_bare_key" ON "reading_days"("user_id", "day") WHERE "book_title" IS NULL;
