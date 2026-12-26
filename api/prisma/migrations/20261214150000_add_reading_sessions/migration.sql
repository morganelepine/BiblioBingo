-- Timed readings of the book in progress, for the reading speed stats.
CREATE TABLE "reading_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID,
    "book_title" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL,
    "ended_at" TIMESTAMPTZ(6) NOT NULL,
    "duration_seconds" INTEGER NOT NULL,
    "pages" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reading_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reading_sessions_duration_check" CHECK ("duration_seconds" > 0),
    CONSTRAINT "reading_sessions_pages_check" CHECK ("pages" >= 0),
    CONSTRAINT "reading_sessions_ended_check" CHECK ("ended_at" >= "started_at")
);

CREATE INDEX "idx_reading_sessions_user_started" ON "reading_sessions"("user_id", "started_at");
CREATE INDEX "idx_reading_sessions_book_id" ON "reading_sessions"("book_id");

ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE SET NULL ON UPDATE CASCADE;
