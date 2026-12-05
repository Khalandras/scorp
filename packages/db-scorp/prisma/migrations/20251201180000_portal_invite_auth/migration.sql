-- AlterTable
ALTER TABLE "User" ALTER COLUMN "discordId" DROP NOT NULL;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "loginUsername" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordHash" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_loginUsername_key" ON "User"("loginUsername");
CREATE INDEX IF NOT EXISTS "User_loginUsername_idx" ON "User"("loginUsername");
DO $$ BEGIN
  CREATE TYPE "PortalInviteKind" AS ENUM ('EMPLOYER_OWNER', 'CLIENT_RECORD', 'MATTER_CLIENT');
EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN
  CREATE TYPE "PortalInviteStatus" AS ENUM ('ACTIVE', 'REVOKED', 'CONSUMED', 'EXPIRED', 'RESERVED');
EXCEPTION WHEN duplicate_object THEN null; END $$;
CREATE TABLE IF NOT EXISTS "PortalInvite" (
    "id" TEXT NOT NULL,
    "kind" "PortalInviteKind" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "status" "PortalInviteStatus" NOT NULL DEFAULT 'ACTIVE',
    "employerOrgId" TEXT,
    "clientRecordId" TEXT,
    "matterId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "consumedByUserId" TEXT,
    "reservedForUserId" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    CONSTRAINT "PortalInvite_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "PatronAttachmentRequest" (
    "id" TEXT NOT NULL,
    "portalInviteId" TEXT NOT NULL,
    "employerOrgId" TEXT NOT NULL,
    "requesterUserId" TEXT NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "resolvedById" TEXT,
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    CONSTRAINT "PatronAttachmentRequest_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PortalInvite_tokenHash_key" ON "PortalInvite"("tokenHash");
