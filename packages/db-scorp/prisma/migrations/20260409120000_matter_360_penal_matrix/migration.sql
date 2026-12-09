-- CreateEnum
CREATE TYPE "MatterChargeProsecutionStatus" AS ENUM ('MAINTAINED', 'REQUALIFIED', 'DROPPED');

-- CreateEnum
CREATE TYPE "MatterChargeStrategy" AS ENUM ('PLEA', 'TRIAL', 'UNDECIDED');

-- CreateEnum
CREATE TYPE "MatterParticipantRole" AS ENUM ('CLIENT_PRINCIPAL', 'CO_ACCUSE', 'SOCIETE_CONCERNEE', 'TEMOIN', 'PARTIE_ADVERSE', 'PROCUREUR_DOJ');

-- CreateEnum
CREATE TYPE "MatterTimeSessionKind" AS ENUM ('GAV', 'AUDIENCE', 'PROCES', 'CONSEIL');

-- CreateTable
CREATE TABLE "MatterCharge" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "corpusKey" TEXT NOT NULL,
    "infractionId" TEXT NOT NULL,
    "infractionCode" TEXT,
    "label" TEXT NOT NULL,
    "category" TEXT,
    "baseFine" INTEGER,
    "baseJailMinutes" INTEGER,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "arrested" BOOLEAN NOT NULL DEFAULT true,
    "prosecutionStatus" "MatterChargeProsecutionStatus" NOT NULL DEFAULT 'MAINTAINED',
    "strategy" "MatterChargeStrategy" NOT NULL DEFAULT 'UNDECIDED',
    "retained" BOOLEAN NOT NULL DEFAULT false,
    "pleaNotes" TEXT,
    "trialNotes" TEXT,
    "attachmentIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sourceReportAnalysisId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatterCharge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MatterParticipant" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "role" "MatterParticipantRole" NOT NULL,
    "clientRecordId" TEXT,
    "organizationId" TEXT,
    "displayName" TEXT NOT NULL,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatterParticipant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MatterTimeSession" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "MatterTimeSessionKind" NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "durationSeconds" INTEGER,
    "nightEmergency" BOOLEAN NOT NULL DEFAULT false,
    "summary" TEXT,
    "matterEventId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatterTimeSession_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "InterOrgAgreement" ADD COLUMN "matterId" TEXT;

CREATE INDEX "MatterCharge_matterId_idx" ON "MatterCharge"("matterId");
CREATE INDEX "MatterCharge_matterId_retained_idx" ON "MatterCharge"("matterId", "retained");
CREATE INDEX "MatterParticipant_matterId_idx" ON "MatterParticipant"("matterId");
CREATE INDEX "MatterParticipant_clientRecordId_idx" ON "MatterParticipant"("clientRecordId");
CREATE INDEX "MatterParticipant_organizationId_idx" ON "MatterParticipant"("organizationId");
CREATE INDEX "MatterTimeSession_matterId_idx" ON "MatterTimeSession"("matterId");
CREATE INDEX "MatterTimeSession_userId_idx" ON "MatterTimeSession"("userId");
CREATE INDEX "MatterTimeSession_matterId_endedAt_idx" ON "MatterTimeSession"("matterId", "endedAt");
CREATE UNIQUE INDEX "MatterTimeSession_matterEventId_key" ON "MatterTimeSession"("matterEventId");
CREATE INDEX "InterOrgAgreement_matterId_idx" ON "InterOrgAgreement"("matterId");

ALTER TABLE "MatterCharge" ADD CONSTRAINT "MatterCharge_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterParticipant" ADD CONSTRAINT "MatterParticipant_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterParticipant" ADD CONSTRAINT "MatterParticipant_clientRecordId_fkey" FOREIGN KEY ("clientRecordId") REFERENCES "ClientRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MatterParticipant" ADD CONSTRAINT "MatterParticipant_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "EmployerOrganization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MatterTimeSession" ADD CONSTRAINT "MatterTimeSession_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterTimeSession" ADD CONSTRAINT "MatterTimeSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MatterTimeSession" ADD CONSTRAINT "MatterTimeSession_matterEventId_fkey" FOREIGN KEY ("matterEventId") REFERENCES "MatterEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
