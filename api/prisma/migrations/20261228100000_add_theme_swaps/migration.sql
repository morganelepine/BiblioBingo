-- Themes changed by a user on one of their grids ("swap" card).
CREATE TABLE "user_bingo_theme_swaps" (
    "user_bingo_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "theme_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_bingo_theme_swaps_pkey" PRIMARY KEY ("user_bingo_id", "position")
);

ALTER TABLE "user_bingo_theme_swaps" ADD CONSTRAINT "user_bingo_theme_swaps_user_bingo_id_fkey" FOREIGN KEY ("user_bingo_id") REFERENCES "user_bingos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_bingo_theme_swaps" ADD CONSTRAINT "user_bingo_theme_swaps_theme_id_fkey" FOREIGN KEY ("theme_id") REFERENCES "themes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user_bingo_theme_swaps" ADD CONSTRAINT "user_bingo_theme_swaps_position_check" CHECK ("position" >= 0);
