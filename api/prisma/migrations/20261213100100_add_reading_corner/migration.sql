-- One book in progress per reader.
CREATE UNIQUE INDEX "ux_user_books_one_reading" ON "user_books" ("user_id") WHERE "status" = 'reading';

-- Days a reader checked in as having read, in their own time zone.
CREATE TABLE "reading_days" (
    "user_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reading_days_pkey" PRIMARY KEY ("user_id", "day")
);

ALTER TABLE "reading_days" ADD CONSTRAINT "reading_days_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
