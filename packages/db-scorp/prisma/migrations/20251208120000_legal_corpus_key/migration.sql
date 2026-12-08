-- AlterTable LegalArticle: éditions multiples (corpusKey + slug)
ALTER TABLE "LegalArticle" ADD COLUMN IF NOT EXISTS "corpusKey" TEXT NOT NULL DEFAULT 'seven-wl-legacy';

DROP INDEX IF EXISTS "LegalArticle_slug_key";

CREATE UNIQUE INDEX IF NOT EXISTS "LegalArticle_corpusKey_slug_key" ON "LegalArticle"("corpusKey", "slug");

CREATE INDEX IF NOT EXISTS "LegalArticle_corpusKey_workKey_idx" ON "LegalArticle"("corpusKey", "workKey");

UPDATE "LegalArticle" SET "corpusKey" = 'seven-wl-legacy' WHERE "corpusKey" IS NULL OR "corpusKey" = '';

-- AlterTable Matter: corpus juridique figé par dossier
ALTER TABLE "Matter" ADD COLUMN IF NOT EXISTS "legalCorpusKey" TEXT;
