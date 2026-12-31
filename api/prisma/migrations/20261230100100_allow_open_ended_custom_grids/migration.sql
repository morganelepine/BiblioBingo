-- A grid made by a user may have no end date; published ones always have one.
ALTER TABLE "bingo_templates" ALTER COLUMN "valid_until" DROP NOT NULL;
ALTER TABLE "bingo_templates" ADD CONSTRAINT "bingo_templates_valid_until_check" CHECK ("valid_until" IS NOT NULL OR "kind" = 'custom');
-- Account deletion looks a user's own grids up by creator.
CREATE INDEX "idx_bingo_templates_created_by" ON "bingo_templates" ("created_by");
