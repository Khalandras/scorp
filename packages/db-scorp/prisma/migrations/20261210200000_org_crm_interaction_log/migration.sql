-- CreateEnum
CREATE TYPE "OrgCrmStage" AS ENUM ('PROSPECT', 'CONTACTED', 'PROPOSAL', 'ACTIVE', 'RENEWAL');

-- CreateEnum
CREATE TYPE "OrgAccountTier" AS ENUM ('S', 'A', 'B', 'WATCH');

-- CreateEnum
CREATE TYPE "CrmInteractionKind" AS ENUM ('CALL', 'MEETING', 'PAYMENT', 'NOTE', 'SYSTEM');

-- AlterTable
ALTER TABLE "EmployerOrganization" ADD COLUMN "crmStage" "OrgCrmStage" NOT NULL DEFAULT 'PROSPECT',
ADD COLUMN "accountTier" "OrgAccountTier" NOT NULL DEFAULT 'B',
ADD COLUMN "lastInteractionAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "EmployerOrganization_lastInteractionAt_idx" ON "EmployerOrganization"("lastInteractionAt");

-- CreateTable
CREATE TABLE "CrmInteractionLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organizationId" TEXT,
    "clientRecordId" TEXT,
    "matterId" TEXT,
    "authorUserId" TEXT NOT NULL,
    "kind" "CrmInteractionKind" NOT NULL DEFAULT 'NOTE',
    "summary" VARCHAR(500) NOT NULL,

    CONSTRAINT "CrmInteractionLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CrmInteractionLog_organizationId_createdAt_idx" ON "CrmInteractionLog"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "CrmInteractionLog_clientRecordId_createdAt_idx" ON "CrmInteractionLog"("clientRecordId", "createdAt");

-- CreateIndex
CREATE INDEX "CrmInteractionLog_matterId_createdAt_idx" ON "CrmInteractionLog"("matterId", "createdAt");

-- AddForeignKey
ALTER TABLE "CrmInteractionLog" ADD CONSTRAINT "CrmInteractionLog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "EmployerOrganization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrmInteractionLog" ADD CONSTRAINT "CrmInteractionLog_clientRecordId_fkey" FOREIGN KEY ("clientRecordId") REFERENCES "ClientRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrmInteractionLog" ADD CONSTRAINT "CrmInteractionLog_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrmInteractionLog" ADD CONSTRAINT "CrmInteractionLog_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE "EmployerOrganization" eo
SET "crmStage" = 'ACTIVE'
WHERE EXISTS (
  SELECT 1 FROM "ClientEngagement" ce
  WHERE ce."organizationId" = eo.id AND ce.status = 'FINAL'
) OR EXISTS (
  SELECT 1 FROM "Matter" m
  WHERE m."organizationId" = eo.id AND m.status = 'OPEN'
);
