-- CreateEnum
CREATE TYPE "ClientKind" AS ENUM ('INDIVIDUAL', 'ORG_MEMBER', 'MIXED');
CREATE TYPE "OrgRole" AS ENUM ('CEO', 'CO_OWNER', 'MANAGER', 'LEGAL_REP', 'EMPLOYEE', 'CUSTOM');
CREATE TYPE "OrganizationMemberStatus" AS ENUM ('ACTIVE', 'PENDING', 'REVOKED');
CREATE TYPE "MatterVisibility" AS ENUM ('PERSONAL', 'ORG_RESTRICTED', 'ORG_BROAD', 'STAFF_ONLY');

ALTER TABLE "UserProfile" ADD COLUMN "clientKind" "ClientKind" NOT NULL DEFAULT 'INDIVIDUAL';

ALTER TABLE "Matter" ADD COLUMN "organizationId" TEXT,
ADD COLUMN "visibility" "MatterVisibility" NOT NULL DEFAULT 'PERSONAL';

CREATE TABLE "OrganizationMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orgRole" "OrgRole" NOT NULL DEFAULT 'EMPLOYEE',
    "grants" JSONB NOT NULL DEFAULT '{}',
    "status" "OrganizationMemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Matter_organizationId_idx" ON "Matter"("organizationId");
CREATE INDEX "OrganizationMember_userId_idx" ON "OrganizationMember"("userId");
CREATE INDEX "OrganizationMember_organizationId_idx" ON "OrganizationMember"("organizationId");
CREATE UNIQUE INDEX "OrganizationMember_organizationId_userId_key" ON "OrganizationMember"("organizationId", "userId");

ALTER TABLE "Matter" ADD CONSTRAINT "Matter_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "EmployerOrganization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "EmployerOrganization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
