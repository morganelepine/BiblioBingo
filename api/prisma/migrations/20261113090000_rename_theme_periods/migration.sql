-- English identifiers, like every other enum (and no more accented "été").
-- Existing rows follow: RENAME VALUE changes the label, not the stored value.
ALTER TYPE "theme_period" RENAME VALUE 'printemps' TO 'spring';
ALTER TYPE "theme_period" RENAME VALUE 'été' TO 'summer';
ALTER TYPE "theme_period" RENAME VALUE 'automne' TO 'autumn';
ALTER TYPE "theme_period" RENAME VALUE 'hiver' TO 'winter';
