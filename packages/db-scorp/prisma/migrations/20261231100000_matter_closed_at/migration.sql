-- AlterTable
ALTER TABLE "Matter" ADD COLUMN IF NOT EXISTS "closedAt" TIMESTAMP(3);

-- Backfill: dossiers déjà clôturés sans horodatage
UPDATE "Matter" SET "closedAt" = "updatedAt" WHERE "status" = 'CLOSED' AND "closedAt" IS NULL;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Matter_closedAt_idx" ON "Matter"("closedAt");
