-- Accent-insensitive catalogue search: "noel" must find "Noël".
-- unaccent() is only STABLE, so an index needs an IMMUTABLE wrapper with an
-- explicit dictionary (and schema-qualified calls, safe from search_path).
CREATE EXTENSION IF NOT EXISTS "unaccent";

CREATE FUNCTION "search_key"(text) RETURNS text
    LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
    RETURN public.unaccent('public.unaccent'::regdictionary, lower($1));

DROP INDEX "idx_works_title_trgm";
DROP INDEX "idx_authors_name_trgm";
CREATE INDEX "idx_works_title_trgm" ON "works" USING gin (search_key("title") gin_trgm_ops);
CREATE INDEX "idx_authors_name_trgm" ON "authors" USING gin (search_key("name") gin_trgm_ops);
