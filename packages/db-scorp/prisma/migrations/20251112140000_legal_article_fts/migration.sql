-- Full-text search sur les articles juridiques (PostgreSQL)
ALTER TABLE "LegalArticle"
ADD COLUMN IF NOT EXISTS "searchVector" tsvector
GENERATED ALWAYS AS (
  to_tsvector(
    'french',
    coalesce("reference", '') || ' ' || coalesce("title", '') || ' ' || coalesce("body", '')
  )
) STORED;

CREATE INDEX IF NOT EXISTS "LegalArticle_searchVector_idx"
ON "LegalArticle" USING GIN ("searchVector");
