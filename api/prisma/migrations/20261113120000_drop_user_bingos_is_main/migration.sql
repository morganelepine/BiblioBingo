-- The main grid is profiles.main_user_bingo_id alone: is_main duplicated it
-- (Supabase kept them in sync with a trigger). Its partial unique index
-- ux_user_bingos_one_main_active goes with the column.
ALTER TABLE "user_bingos" DROP COLUMN "is_main";
