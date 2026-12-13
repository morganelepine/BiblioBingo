-- Its own migration: Postgres can't use a new enum value in the transaction
-- that adds it, and the next migration's partial index needs it.
ALTER TYPE "user_book_status" ADD VALUE 'reading';
