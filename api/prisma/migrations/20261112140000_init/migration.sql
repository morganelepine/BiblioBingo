-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "bingo_template_kind" AS ENUM ('constant', 'thematic');

-- CreateEnum
CREATE TYPE "theme_category" AS ENUM ('author', 'title', 'cover', 'genre', 'theme', 'reading');

-- CreateEnum
CREATE TYPE "theme_period" AS ENUM ('printemps', 'été', 'automne', 'hiver');

-- CreateEnum
CREATE TYPE "user_book_status" AS ENUM ('read', 'idea');

-- CreateEnum
CREATE TYPE "card_status" AS ENUM ('available', 'used');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "user_id" UUID NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMPTZ(6),
    "refresh_token_expires_at" TIMESTAMPTZ(6),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" UUID NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limits" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "last_request" BIGINT NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_version_requirements" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "min_supported_version" TEXT NOT NULL,
    "latest_version" TEXT NOT NULL,
    "update_message" TEXT,
    "store_url_ios" TEXT,
    "store_url_android" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_version_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "badges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT,
    "criteria" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cards" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT,
    "acquisition_rule" JSONB,
    "coming_soon" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "themes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "label" TEXT NOT NULL,
    "category" "theme_category" NOT NULL,
    "periods" "theme_period"[] DEFAULT ARRAY[]::"theme_period"[],
    "recommended_book_title" TEXT,
    "recommended_book_author" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "themes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bingo_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "grid_size" SMALLINT NOT NULL,
    "kind" "bingo_template_kind" NOT NULL,
    "valid_from" DATE NOT NULL,
    "valid_until" DATE NOT NULL,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archived_at" TIMESTAMPTZ(6),

    CONSTRAINT "bingo_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bingo_template_cells" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "template_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "theme_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bingo_template_cells_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "username" TEXT,
    "is_admin" BOOLEAN NOT NULL DEFAULT false,
    "main_grid_size" SMALLINT,
    "main_user_bingo_id" UUID,
    "favorite_book_title" TEXT,
    "favorite_book_author" TEXT,
    "expo_push_token" TEXT,
    "notifications_enabled" BOOLEAN NOT NULL DEFAULT false,
    "last_reminder_sent_at" TIMESTAMPTZ(6),
    "show_book_covers" BOOLEAN NOT NULL DEFAULT false,
    "review_prompt_responded_at" TIMESTAMPTZ(6),
    "review_prompt_liked" BOOLEAN,
    "review_prompt_feedback" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_bingos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "grid_size" SMALLINT NOT NULL,
    "is_main" BOOLEAN NOT NULL DEFAULT false,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "archived_at" TIMESTAMPTZ(6),
    "extended_until" DATE,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_bingos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_bingo_cells" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_bingo_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "theme_id" UUID NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "completion_source" TEXT,
    "book_title" TEXT,
    "book_author" TEXT,
    "book_rating" DECIMAL(2,1),
    "book_note" TEXT,
    "cover_url" TEXT,
    "read_at" TIMESTAMPTZ(6),
    "suggested_book_title" TEXT,
    "suggested_book_author" TEXT,
    "suggested_cover_url" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_bingo_cells_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_books" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "status" "user_book_status" NOT NULL,
    "book_title" TEXT NOT NULL,
    "book_author" TEXT,
    "book_rating" DECIMAL(2,1),
    "book_note" TEXT,
    "cover_url" TEXT,
    "read_at" TIMESTAMPTZ(6),
    "linked_cell_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_badges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "badge_id" UUID NOT NULL,
    "earned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_cards" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "card_type_id" UUID NOT NULL,
    "status" "card_status" NOT NULL DEFAULT 'available',
    "used_at" TIMESTAMPTZ(6),
    "used_on_user_bingo_cell_id" UUID,
    "used_on_theme_id" UUID,
    "used_on_grid_id" UUID,
    "granted_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "friendships" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requester_id" UUID NOT NULL,
    "addressee_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "friendships_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "rate_limits_key_key" ON "rate_limits"("key");

-- CreateIndex
CREATE UNIQUE INDEX "badges_code_key" ON "badges"("code");

-- CreateIndex
CREATE UNIQUE INDEX "cards_code_key" ON "cards"("code");

-- CreateIndex
CREATE INDEX "idx_bingo_templates_kind_active" ON "bingo_templates"("kind", "valid_from", "valid_until");

-- CreateIndex
CREATE UNIQUE INDEX "bingo_template_cells_template_id_position_key" ON "bingo_template_cells"("template_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_username_key" ON "profiles"("username");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_main_user_bingo_id_key" ON "profiles"("main_user_bingo_id");

-- CreateIndex
CREATE INDEX "idx_user_bingos_user_active_created" ON "user_bingos"("user_id", "is_archived", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_user_bingo_cells_theme_id" ON "user_bingo_cells"("theme_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_bingo_cells_user_bingo_id_position_key" ON "user_bingo_cells"("user_bingo_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "user_badges_user_id_badge_id_key" ON "user_badges"("user_id", "badge_id");

-- CreateIndex
CREATE INDEX "user_cards_user_id_status_idx" ON "user_cards"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_cards_user_id_granted_reason_card_type_key" ON "user_cards"("user_id", "granted_reason", "card_type_id");

-- CreateIndex
CREATE INDEX "idx_friendships_addressee" ON "friendships"("addressee_id", "status");

-- CreateIndex
CREATE INDEX "idx_friendships_requester" ON "friendships"("requester_id", "status");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bingo_templates" ADD CONSTRAINT "bingo_templates_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bingo_template_cells" ADD CONSTRAINT "bingo_template_cells_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "bingo_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bingo_template_cells" ADD CONSTRAINT "bingo_template_cells_theme_id_fkey" FOREIGN KEY ("theme_id") REFERENCES "themes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_main_user_bingo_id_fkey" FOREIGN KEY ("main_user_bingo_id") REFERENCES "user_bingos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bingos" ADD CONSTRAINT "user_bingos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bingos" ADD CONSTRAINT "user_bingos_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "bingo_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_user_bingo_id_fkey" FOREIGN KEY ("user_bingo_id") REFERENCES "user_bingos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_theme_id_fkey" FOREIGN KEY ("theme_id") REFERENCES "themes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_linked_cell_id_fkey" FOREIGN KEY ("linked_cell_id") REFERENCES "user_bingo_cells"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_badge_id_fkey" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_cards" ADD CONSTRAINT "user_cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_cards" ADD CONSTRAINT "user_cards_card_type_id_fkey" FOREIGN KEY ("card_type_id") REFERENCES "cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_cards" ADD CONSTRAINT "user_cards_used_on_user_bingo_cell_id_fkey" FOREIGN KEY ("used_on_user_bingo_cell_id") REFERENCES "user_bingo_cells"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_cards" ADD CONSTRAINT "user_cards_used_on_theme_id_fkey" FOREIGN KEY ("used_on_theme_id") REFERENCES "themes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_cards" ADD CONSTRAINT "user_cards_used_on_grid_id_fkey" FOREIGN KEY ("used_on_grid_id") REFERENCES "bingo_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_addressee_id_fkey" FOREIGN KEY ("addressee_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- Hand-written: what schema.prisma can't express.
-- ============================================================

-- CHECK constraints
ALTER TABLE "app_version_requirements" ADD CONSTRAINT "app_version_requirements_id_check" CHECK ("id" = 1);
ALTER TABLE "bingo_templates" ADD CONSTRAINT "bingo_templates_check" CHECK ("valid_from" <= "valid_until");
ALTER TABLE "bingo_templates" ADD CONSTRAINT "bingo_templates_grid_size_check" CHECK ("grid_size" IN (3, 6, 9, 12, 24, 36, 48, 60));
ALTER TABLE "bingo_template_cells" ADD CONSTRAINT "bingo_template_cells_position_check" CHECK ("position" >= 0);
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_main_grid_size_check" CHECK ("main_grid_size" IN (6, 12, 24, 36, 48, 60));
ALTER TABLE "user_bingos" ADD CONSTRAINT "user_bingos_grid_size_check" CHECK ("grid_size" IN (3, 6, 9, 12, 24, 36, 48, 60));
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_position_check" CHECK ("position" >= 0);
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_book_rating_check" CHECK ("book_rating" >= 1 AND "book_rating" <= 5 AND "book_rating" * 2 = trunc("book_rating" * 2));
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_completion_source_check" CHECK ("completion_source" IS NULL OR "completion_source" = 'joker');
ALTER TABLE "user_bingo_cells" ADD CONSTRAINT "user_bingo_cells_book_note_check" CHECK (char_length("book_note") <= 500);
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_book_rating_check" CHECK ("book_rating" >= 1 AND "book_rating" <= 5 AND "book_rating" * 2 = trunc("book_rating" * 2));
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_check" CHECK ("status" = 'read' OR ("book_rating" IS NULL AND "read_at" IS NULL));
ALTER TABLE "user_books" ADD CONSTRAINT "user_books_book_note_check" CHECK (char_length("book_note") <= 500);
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_check" CHECK ("requester_id" <> "addressee_id");
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_status_check" CHECK ("status" IN ('pending', 'accepted', 'rejected'));

-- Partial / expression indexes
CREATE INDEX "idx_user_bingo_cells_completed_books" ON "user_bingo_cells" ("read_at" DESC) WHERE "completed" = true AND "book_title" IS NOT NULL;
CREATE UNIQUE INDEX "ux_user_bingos_one_main_active" ON "user_bingos" ("user_id") WHERE "is_main" = true AND "is_archived" = false;
-- One friendship per pair of users, whoever sent the request.
CREATE UNIQUE INDEX "ux_friendships_unordered_pair" ON "friendships" (LEAST("requester_id", "addressee_id"), GREATEST("requester_id", "addressee_id"));

-- updated_at stamping (purely mechanical, allowed in SQL by AGENTS.md)
CREATE FUNCTION "set_updated_at"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER "set_updated_at_on_app_version_requirements" BEFORE UPDATE ON "app_version_requirements" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_bingo_templates" BEFORE UPDATE ON "bingo_templates" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_friendships" BEFORE UPDATE ON "friendships" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_user_bingo_cells" BEFORE UPDATE ON "user_bingo_cells" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_user_bingos" BEFORE UPDATE ON "user_bingos" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_user_books" BEFORE UPDATE ON "user_books" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_users" BEFORE UPDATE ON "users" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_sessions" BEFORE UPDATE ON "sessions" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_accounts" BEFORE UPDATE ON "accounts" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
CREATE TRIGGER "set_updated_at_on_verifications" BEFORE UPDATE ON "verifications" FOR EACH ROW EXECUTE FUNCTION "set_updated_at"();
