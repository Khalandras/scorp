-- CreateEnum
CREATE TYPE "ProcedureActStatus" AS ENUM ('DRAFT', 'FINAL');

-- AlterEnum
ALTER TYPE "MatterExportKind" ADD VALUE 'PROCEDURE_ACT';

-- CreateTable
CREATE TABLE "ProcedureAct" (
    "id" TEXT NOT NULL,
    "templateKey" TEXT NOT NULL,
    "status" "ProcedureActStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "recipientLabel" TEXT,
    "matterId" TEXT,
    "clientRecordId" TEXT,
    "legalCorpusKey" TEXT NOT NULL DEFAULT 'seven-wl-thomas',
    "paramsJson" JSONB NOT NULL DEFAULT '{}',
    "lastRasterAt" TIMESTAMP(3),
    "sheetPageCount" INTEGER NOT NULL DEFAULT 0,
    "jpegStorageKeys" JSONB,
    "matterExportId" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "updatedByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProcedureAct_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProcedureActRevision" (
    "id" TEXT NOT NULL,
    "actId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "paramsSnapshotJson" JSONB NOT NULL,
    "sheetPageCount" INTEGER NOT NULL,
    "jpegStorageKeys" JSONB NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcedureActRevision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProcedureAct_matterId_updatedAt_idx" ON "ProcedureAct"("matterId", "updatedAt");
CREATE INDEX "ProcedureAct_clientRecordId_updatedAt_idx" ON "ProcedureAct"("clientRecordId", "updatedAt");
CREATE INDEX "ProcedureAct_createdByUserId_status_idx" ON "ProcedureAct"("createdByUserId", "status");
CREATE INDEX "ProcedureAct_templateKey_idx" ON "ProcedureAct"("templateKey");
CREATE INDEX "ProcedureActRevision_actId_idx" ON "ProcedureActRevision"("actId");
CREATE UNIQUE INDEX "ProcedureActRevision_actId_revisionNumber_key" ON "ProcedureActRevision"("actId", "revisionNumber");

ALTER TABLE "ProcedureAct" ADD CONSTRAINT "ProcedureAct_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProcedureAct" ADD CONSTRAINT "ProcedureAct_clientRecordId_fkey" FOREIGN KEY ("clientRecordId") REFERENCES "ClientRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProcedureAct" ADD CONSTRAINT "ProcedureAct_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProcedureAct" ADD CONSTRAINT "ProcedureAct_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProcedureActRevision" ADD CONSTRAINT "ProcedureActRevision_actId_fkey" FOREIGN KEY ("actId") REFERENCES "ProcedureAct"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProcedureActRevision" ADD CONSTRAINT "ProcedureActRevision_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
