-- 26 cells: the alphabet grid, one letter per cell. Thematic only, so
-- profiles.main_grid_size keeps its own list.
ALTER TABLE "bingo_templates" DROP CONSTRAINT "bingo_templates_grid_size_check";
ALTER TABLE "bingo_templates" ADD CONSTRAINT "bingo_templates_grid_size_check" CHECK ("grid_size" IN (3, 6, 9, 12, 24, 26, 36, 48, 60));
ALTER TABLE "user_bingos" DROP CONSTRAINT "user_bingos_grid_size_check";
ALTER TABLE "user_bingos" ADD CONSTRAINT "user_bingos_grid_size_check" CHECK ("grid_size" IN (3, 6, 9, 12, 24, 26, 36, 48, 60));
