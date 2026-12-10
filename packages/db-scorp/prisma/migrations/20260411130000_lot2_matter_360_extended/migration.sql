-- CreateEnum
CREATE TYPE "EvidenceCustodyStatus" AS ENUM ('VALIDATED', 'PROCEDURAL_DEFECT', 'SEALED');
CREATE TYPE "MatterExportKind" AS ENUM ('AUDIENCE_KIT', 'PLEA_OFFER', 'SUMMONS', 'EVIDENCE_ROLL');

-- AlterEnum
ALTER TYPE "MatterChargeProsecutionStatus" ADD VALUE IF NOT EXISTS 'ARRESTED';
ALTER TYPE "MatterChargeProsecutionStatus" ADD VALUE IF NOT EXISTS 'CHARGED_DOJ';

-- AlterTable
ALTER TABLE "PoliceReportAttachment" ADD COLUMN "custodyStatus" "EvidenceCustodyStatus" NOT NULL DEFAULT 'SEALED',
ADD COLUMN "verifiedByUserId" TEXT,
ADD COLUMN "verifiedAt" TIMESTAMP(3),
ADD COLUMN "originNote" TEXT;

-- CreateTable
CREATE TABLE "MatterTask" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "assignedToUserId" TEXT,
    "dueAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatterTask_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MatterInternalNote" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "authorUserId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatterInternalNote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MatterAuditLog" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatterAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MatterExport" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "kind" "MatterExportKind" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatterExport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MatterTask_matterId_idx" ON "MatterTask"("matterId");
CREATE INDEX "MatterTask_assignedToUserId_dueAt_idx" ON "MatterTask"("assignedToUserId", "dueAt");
CREATE INDEX "MatterInternalNote_matterId_createdAt_idx" ON "MatterInternalNote"("matterId", "createdAt");
CREATE INDEX "MatterAuditLog_matterId_createdAt_idx" ON "MatterAuditLog"("matterId", "createdAt");
CREATE INDEX "MatterExport_matterId_kind_idx" ON "MatterExport"("matterId", "kind");
CREATE INDEX "MatterExport_matterId_createdAt_idx" ON "MatterExport"("matterId", "createdAt");

-- AddForeignKey
ALTER TABLE "PoliceReportAttachment" ADD CONSTRAINT "PoliceReportAttachment_verifiedByUserId_fkey" FOREIGN KEY ("verifiedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "MatterTask" ADD CONSTRAINT "MatterTask_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterTask" ADD CONSTRAINT "MatterTask_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MatterTask" ADD CONSTRAINT "MatterTask_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MatterInternalNote" ADD CONSTRAINT "MatterInternalNote_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterInternalNote" ADD CONSTRAINT "MatterInternalNote_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MatterAuditLog" ADD CONSTRAINT "MatterAuditLog_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterAuditLog" ADD CONSTRAINT "MatterAuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "MatterExport" ADD CONSTRAINT "MatterExport_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterExport" ADD CONSTRAINT "MatterExport_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
