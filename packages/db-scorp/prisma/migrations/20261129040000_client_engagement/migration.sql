-- CreateEnum
CREATE TYPE "ClientEngagementStatus" AS ENUM ('DRAFT', 'NEGOTIATING', 'FINAL', 'VOID');

-- CreateTable
CREATE TABLE "ClientEngagement" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "status" "ClientEngagementStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "paramsJson" JSONB NOT NULL,
    "paramsHash" TEXT NOT NULL,
    "matterId" TEXT,
    "organizationId" TEXT,
    "clientLabel" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "updatedByUserId" TEXT,
    "finalizedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientEngagement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClientEngagementRevision" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "paramsSnapshotJson" JSONB NOT NULL,
    "paramsHash" TEXT NOT NULL,
    "pdfStorageKey" TEXT NOT NULL,
    "pdfSha256" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "generatedByUserId" TEXT NOT NULL,

    CONSTRAINT "ClientEngagementRevision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ClientEngagement_templateId_status_idx" ON "ClientEngagement"("templateId", "status");
CREATE INDEX "ClientEngagement_matterId_idx" ON "ClientEngagement"("matterId");
CREATE INDEX "ClientEngagement_organizationId_idx" ON "ClientEngagement"("organizationId");
CREATE INDEX "ClientEngagement_createdByUserId_idx" ON "ClientEngagement"("createdByUserId");
CREATE UNIQUE INDEX "ClientEngagementRevision_engagementId_version_key" ON "ClientEngagementRevision"("engagementId", "version");
CREATE INDEX "ClientEngagementRevision_engagementId_idx" ON "ClientEngagementRevision"("engagementId");

ALTER TABLE "ClientEngagement" ADD CONSTRAINT "ClientEngagement_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClientEngagement" ADD CONSTRAINT "ClientEngagement_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "EmployerOrganization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClientEngagement" ADD CONSTRAINT "ClientEngagement_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClientEngagement" ADD CONSTRAINT "ClientEngagement_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClientEngagementRevision" ADD CONSTRAINT "ClientEngagementRevision_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "ClientEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClientEngagementRevision" ADD CONSTRAINT "ClientEngagementRevision_generatedByUserId_fkey" FOREIGN KEY ("generatedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
