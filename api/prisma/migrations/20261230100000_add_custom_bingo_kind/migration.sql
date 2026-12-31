-- Its own migration: Postgres can't use a new enum value in the transaction
-- that adds it, and the next migration's CHECK needs it.
ALTER TYPE "bingo_template_kind" ADD VALUE 'custom';
