CREATE TYPE "AccountClaimKind" AS ENUM ('CLIENT_RECORD', 'EMPLOYER_ORG');
CREATE TYPE "AccountClaimStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
ALTER TABLE "ClientRecord" ADD COLUMN IF NOT EXISTS "portalDiscordId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "ClientRecord_portalDiscordId_key" ON "ClientRecord"("portalDiscordId");
CREATE TABLE IF NOT EXISTS "AccountClaimRequest" (
    "id" TEXT NOT NULL,
    "kind" "AccountClaimKind" NOT NULL,
    "status" "AccountClaimStatus" NOT NULL DEFAULT 'PENDING',
    "requesterUserId" TEXT NOT NULL,
    "clientRecordId" TEXT,
    "employerOrgId" TEXT,
    "claimedRoleLabel" TEXT,
    "identityNote" TEXT NOT NULL,
    "auditSearchHint" TEXT,
    "autoApproved" BOOLEAN NOT NULL DEFAULT false,
    "reviewedByUserId" TEXT,
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    CONSTRAINT "AccountClaimRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AccountClaimRequest_status_idx" ON "AccountClaimRequest"("status");
CREATE INDEX IF NOT EXISTS "AccountClaimRequest_requesterUserId_status_idx" ON "AccountClaimRequest"("requesterUserId", "status");
CREATE INDEX IF NOT EXISTS "AccountClaimRequest_kind_status_idx" ON "AccountClaimRequest"("kind", "status");
CREATE INDEX IF NOT EXISTS "AccountClaimRequest_clientRecordId_idx" ON "AccountClaimRequest"("clientRecordId");
CREATE INDEX IF NOT EXISTS "AccountClaimRequest_employerOrgId_idx" ON "AccountClaimRequest"("employerOrgId");
ALTER TABLE "AccountClaimRequest" DROP CONSTRAINT IF EXISTS "AccountClaimRequest_requesterUserId_fkey";
ALTER TABLE "AccountClaimRequest" ADD CONSTRAINT "AccountClaimRequest_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AccountClaimRequest" DROP CONSTRAINT IF EXISTS "AccountClaimRequest_clientRecordId_fkey";
ALTER TABLE "AccountClaimRequest" ADD CONSTRAINT "AccountClaimRequest_clientRecordId_fkey" FOREIGN KEY ("clientRecordId") REFERENCES "ClientRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AccountClaimRequest" DROP CONSTRAINT IF EXISTS "AccountClaimRequest_employerOrgId_fkey";
ALTER TABLE "AccountClaimRequest" ADD CONSTRAINT "AccountClaimRequest_employerOrgId_fkey" FOREIGN KEY ("employerOrgId") REFERENCES "EmployerOrganization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AccountClaimRequest" DROP CONSTRAINT IF EXISTS "AccountClaimRequest_reviewedByUserId_fkey";
ALTER TABLE "AccountClaimRequest" ADD CONSTRAINT "AccountClaimRequest_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
