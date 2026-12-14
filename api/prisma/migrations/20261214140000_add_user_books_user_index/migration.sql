-- Every library and stats query filters user_books by owner (and often status).
CREATE INDEX "idx_user_books_user_status" ON "user_books"("user_id", "status");
