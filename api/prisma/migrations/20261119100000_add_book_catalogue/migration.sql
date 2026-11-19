-- Shared book catalogue: works (texts) -> books (editions), authors, genres.
-- Legacy book_title/book_author/cover_url columns stay until the backfill
-- script has filled the new book_id columns.

-- CreateEnum
CREATE TYPE "book_source" AS ENUM ('bnf', 'google_books', 'open_library', 'manual');

-- CreateEnum
CREATE TYPE "book_format" AS ENUM ('pocket', 'paperback', 'hardcover', 'ebook', 'audiobook', 'other');

-- CreateEnum
CREATE TYPE "genre_source" AS ENUM ('auto', 'admin');

-- AlterTable
ALTER TABLE "themes" ADD COLUMN     "recommended_book_id" UUID;

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "favorite_book_id" UUID;

-- AlterTable
ALTER TABLE "user_bingo_cells" ADD COLUMN     "book_id" UUID,
ADD COLUMN     "suggested_book_id" UUID;

-- AlterTable
ALTER TABLE "user_books" ADD COLUMN     "book_id" UUID;

-- CreateTable
CREATE TABLE "authors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "bio" TEXT,
    "photo_url" TEXT,
    "birth_year" SMALLINT,
    "death_year" SMALLINT,
    "bnf_ark" TEXT,
    "ol_key" TEXT,
    "wikidata_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "works" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "original_title" TEXT,
    "original_language" CHAR(2),
    "description" TEXT,
    "description_source" "book_source",
    "first_published_year" SMALLINT,
    "ol_work_key" TEXT,
    "bnf_ark" TEXT,
    "default_book_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "works_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_authors" (
    "work_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL DEFAULT 0,

    CONSTRAINT "work_authors_pkey" PRIMARY KEY ("work_id","author_id")
);

-- CreateTable
CREATE TABLE "books" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "work_id" UUID NOT NULL,
    "isbn13" TEXT,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "publisher" TEXT,
    "collection" TEXT,
    "format" "book_format",
    "page_count" SMALLINT,
    "language" CHAR(2),
    "published_year" SMALLINT,
    "cover_url" TEXT,
    "source" "book_source" NOT NULL,
    "source_id" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "genres" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "position" SMALLINT NOT NULL,
    "match_keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "genres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_genres" (
    "work_id" UUID NOT NULL,
    "genre_id" UUID NOT NULL,
    "source" "genre_source" NOT NULL DEFAULT 'auto',

    CONSTRAINT "work_genres_pkey" PRIMARY KEY ("work_id","genre_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "authors_bnf_ark_key" ON "authors"("bnf_ark");

-- CreateIndex
CREATE UNIQUE INDEX "authors_ol_key_key" ON "authors"("ol_key");

-- CreateIndex
CREATE UNIQUE INDEX "authors_wikidata_id_key" ON "authors"("wikidata_id");

-- CreateIndex
CREATE UNIQUE INDEX "works_ol_work_key_key" ON "works"("ol_work_key");

-- CreateIndex
CREATE UNIQUE INDEX "works_bnf_ark_key" ON "works"("bnf_ark");

-- CreateIndex
CREATE UNIQUE INDEX "works_default_book_id_key" ON "works"("default_book_id");

-- CreateIndex
CREATE INDEX "idx_work_authors_author_id" ON "work_authors"("author_id");

-- CreateIndex
CREATE UNIQUE INDEX "books_isbn13_key" ON "books"("isbn13");

-- CreateIndex
CREATE INDEX "idx_books_work_id" ON "books"("work_id");

-- CreateIndex
CREATE UNIQUE INDEX "books_source_source_id_key" ON "books"("source", "source_id");

-- CreateIndex
CREATE UNIQUE INDEX "genres_code_key" ON "genres"("code");

-- CreateIndex
CREATE INDEX "idx_work_genres_genre_id" ON "work_genres"("genre_id");

-- CreateIndex
CREATE INDEX "idx_user_bingo_cells_book_id" ON "user_bingo_cells"("book_id");

-- CreateIndex
CREATE INDEX "idx_user_books_book_id" ON "user_books"("book_id");

-- AddForeignKey
ALTER TABLE "themes" ADD CONSTRAINT "themes_recommended_book_id_fkey" FOREIGN KEY ("recommended_book_id") REFERENCES "books"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "works" ADD CONSTRAINT "works_default_book_id_fkey" FOREIGN KEY ("default_book_id") REFERENCES "books"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_authors" ADD CONSTRAINT "work_authors_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "works"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_authors" ADD CONSTRAINT "work_authors_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "works"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_genres" ADD CONSTRAINT "work_genres_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "works"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_genres" ADD CONSTRAINT "work_genres_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_favorite_book_id_fkey" FOREIGN KEY ("favorite_book_id") REFERENCES "books"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_suggested_book_id_fkey" FOREIGN KEY ("suggested_book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- CHECK constraints
ALTER TABLE "books" ADD CONSTRAINT "books_isbn13_check" CHECK ("isbn13" ~ '^97[89][0-9]{10}$');
ALTER TABLE "books" ADD CONSTRAINT "books_page_count_check" CHECK ("page_count" > 0);
ALTER TABLE "books" ADD CONSTRAINT "books_source_id_check" CHECK ("source" = 'manual' OR "source_id" IS NOT NULL);
ALTER TABLE "authors" ADD CONSTRAINT "authors_years_check" CHECK ("death_year" IS NULL OR "birth_year" IS NULL OR "death_year" >= "birth_year");
ALTER TABLE "work_authors" ADD CONSTRAINT "work_authors_position_check" CHECK ("position" >= 0);

-- Local search on titles and author names (ILIKE '%…%' / similarity)
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE INDEX "idx_works_title_trgm" ON "works" USING gin (lower("title") gin_trgm_ops);
CREATE INDEX "idx_authors_name_trgm" ON "authors" USING gin (lower("name") gin_trgm_ops);

-- updated_at stamping
CREATE TRIGGER "set_updated_at_on_authors" BEFORE UPDATE ON "authors" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_works" BEFORE UPDATE ON "works" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_books" BEFORE UPDATE ON "books" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();

-- Initial genre list (then admin-managed in the backoffice)
INSERT INTO "genres" ("code", "label", "position", "match_keywords") VALUES
  ('literary',     'Littérature contemporaine', 1,  ARRAY['roman francais', 'literary fiction', 'fiction general', 'litterature contemporaine']),
  ('classic',      'Classique',                 2,  ARRAY['classics', 'litterature classique', 'classiques']),
  ('crime',        'Policier & polar',          3,  ARRAY['roman policier', 'detective', 'mystery', 'polar', 'crime']),
  ('thriller',     'Thriller',                  4,  ARRAY['thriller', 'thrillers', 'suspense', 'roman a suspense']),
  ('romance',      'Romance',                   5,  ARRAY['roman d''amour', 'romance', 'love stories', 'romans sentimentaux']),
  ('fantasy',      'Fantasy',                   6,  ARRAY['fantasy', 'fantasy fiction', 'merveilleux']),
  ('scifi',        'Science-fiction',           7,  ARRAY['science-fiction', 'science fiction', 'dystopie', 'anticipation']),
  ('horror',       'Fantastique & horreur',     8,  ARRAY['fantastique', 'horror', 'epouvante', 'horreur']),
  ('historical',   'Roman historique',          9,  ARRAY['roman historique', 'historical fiction', 'romans historiques']),
  ('feelgood',     'Feel-good',                 10, ARRAY['feel-good', 'feel good', 'humour', 'comedie']),
  ('young_adult',  'Young adult',               11, ARRAY['young adult', 'adolescents', 'romans pour adolescents']),
  ('children',     'Jeunesse',                  12, ARRAY['juvenile fiction', 'livres pour enfants', 'jeunesse']),
  ('comics',       'BD & comics',               13, ARRAY['bandes dessinees', 'bande dessinee', 'comics', 'roman graphique', 'graphic novels']),
  ('manga',        'Manga',                     14, ARRAY['manga', 'mangas']),
  ('biography',    'Biographie & témoignage',   15, ARRAY['biographies', 'biography', 'autobiographie', 'memoires', 'recits personnels']),
  ('essay',        'Essai & société',           16, ARRAY['essais', 'sciences sociales', 'philosophie', 'politique', 'social science']),
  ('self_help',    'Développement personnel',   17, ARRAY['developpement personnel', 'self-help', 'psychologie']),
  ('poetry_drama', 'Poésie & théâtre',          18, ARRAY['poesie', 'theatre', 'poetry', 'drama']);
