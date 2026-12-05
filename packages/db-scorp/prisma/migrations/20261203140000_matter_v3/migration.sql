-- CreateEnum
CREATE TYPE "MatterEventType" AS ENUM ('ARREST_MEA', 'CABINET_TAKEN', 'GAV', 'POLICE_AUDITION', 'PROC_INTERROGATION', 'PLEA_NEGOTIATION', 'COMPARUTION', 'PROCEDURE_ADVANCED', 'OTHER');

-- CreateEnum
CREATE TYPE "PoliceReportEvidenceSide" AS ENUM ('CHARGE', 'DEFENSE');

-- AlterTable
ALTER TABLE "MatterEvent" ADD COLUMN "eventType" "MatterEventType" NOT NULL DEFAULT 'OTHER';

-- CreateIndex
CREATE INDEX "MatterEvent_matterId_eventType_idx" ON "MatterEvent"("matterId", "eventType");

-- AlterTable
ALTER TABLE "CommisPresence" ADD COLUMN "agentDirectoryId" TEXT;

-- CreateTable
CREATE TABLE "PoliceReportAttachment" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "side" "PoliceReportEvidenceSide" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "caption" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PoliceReportAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PoliceReportAttachment_reportId_idx" ON "PoliceReportAttachment"("reportId");

-- CreateIndex
CREATE INDEX "PoliceReportAttachment_matterId_idx" ON "PoliceReportAttachment"("matterId");

-- AddForeignKey
ALTER TABLE "PoliceReportAttachment" ADD CONSTRAINT "PoliceReportAttachment_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "PoliceReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PoliceReportAttachment" ADD CONSTRAINT "PoliceReportAttachment_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PoliceReportAttachment" ADD CONSTRAINT "PoliceReportAttachment_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
