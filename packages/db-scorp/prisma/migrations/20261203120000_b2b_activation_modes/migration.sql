-- CreateEnum
CREATE TYPE "InterOrgActivationMode" AS ENUM ('ASYNC', 'CO_PRESENT_ATTEST', 'CO_PRESENT_DUAL');

-- CreateEnum
CREATE TYPE "InterOrgCabinetVisaPolicy" AS ENUM ('NONE', 'OPTIONAL_AFTER', 'REQUIRED_BEFORE_ACTIVE');

-- CreateEnum
CREATE TYPE "InterOrgCabinetVisaStatus" AS ENUM ('NOT_REQUESTED', 'PENDING', 'GRANTED', 'DENIED');

-- AlterEnum
ALTER TYPE "InterOrgAgreementStatus" ADD VALUE 'PENDING_DUAL_SIGNATURE' AFTER 'PENDING_COUNTERPARTY';

-- AlterTable
ALTER TABLE "InterOrgAgreement"
  ADD COLUMN "customArticlesJson" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "activationMode" "InterOrgActivationMode" NOT NULL DEFAULT 'CO_PRESENT_ATTEST',
  ADD COLUMN "cabinetVisaPolicy" "InterOrgCabinetVisaPolicy" NOT NULL DEFAULT 'NONE',
  ADD COLUMN "cabinetVisaStatus" "InterOrgCabinetVisaStatus" NOT NULL DEFAULT 'NOT_REQUESTED',
  ADD COLUMN "activatedAt" TIMESTAMP(3),
  ADD COLUMN "partyAConfirmedAt" TIMESTAMP(3),
  ADD COLUMN "partyBConfirmedAt" TIMESTAMP(3),
  ADD COLUMN "coPresentNote" TEXT,
  ADD COLUMN "pdfUpdatedAt" TIMESTAMP(3),
  ADD COLUMN "sheetUpdatedAt" TIMESTAMP(3),
  ADD COLUMN "sheetPageCount" INTEGER,
  ADD COLUMN "sheetRasterStatus" "ContractSheetRasterStatus";

UPDATE "InterOrgAgreement"
SET
  "activationMode" = 'ASYNC',
  "cabinetVisaPolicy" = 'REQUIRED_BEFORE_ACTIVE'
WHERE "sentAt" IS NOT NULL OR "status"::text NOT IN ('DRAFT', 'CANCELLED');
