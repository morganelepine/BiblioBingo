-- The app lets readers give half a heart (0.5).
ALTER TABLE "user_bingo_cells" DROP CONSTRAINT "user_bingo_cells_book_rating_check";
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_book_rating_check" CHECK ("book_rating" >= 0.5 AND "book_rating" <= 5 AND "book_rating" * 2 = trunc("book_rating" * 2));

ALTER TABLE "user_books" DROP CONSTRAINT "user_books_book_rating_check";
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_book_rating_check" CHECK ("book_rating" >= 0.5 AND "book_rating" <= 5 AND "book_rating" * 2 = trunc("book_rating" * 2));
