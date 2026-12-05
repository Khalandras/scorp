-- CreateEnum
CREATE TYPE "ContractSheetRasterStatus" AS ENUM ('READY', 'PARTIAL', 'FAILED');

-- AlterTable
ALTER TABLE "EmployerOrganization" ADD COLUMN IF NOT EXISTS "logoStorageKey" TEXT;
ALTER TABLE "EmployerOrganization" ADD COLUMN IF NOT EXISTS "contractThemeJson" JSONB;

-- AlterTable
ALTER TABLE "EmploymentContract" ADD COLUMN IF NOT EXISTS "sheetFullPageCount" INTEGER;
ALTER TABLE "EmploymentContract" ADD COLUMN IF NOT EXISTS "sheetFichePageCount" INTEGER;
ALTER TABLE "EmploymentContract" ADD COLUMN IF NOT EXISTS "sheetRasterStatus" "ContractSheetRasterStatus";
ALTER TABLE "EmploymentContract" ADD COLUMN IF NOT EXISTS "pdfUpdatedAt" TIMESTAMP(3);

UPDATE "EmploymentContract"
SET "sheetFullPageCount" = "sheetPageCount"
WHERE "sheetFullPageCount" IS NULL AND "sheetPageCount" IS NOT NULL;
