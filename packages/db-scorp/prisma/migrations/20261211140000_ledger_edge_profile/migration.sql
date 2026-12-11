-- CreateEnum
CREATE TYPE "LedgerEdgeCategory" AS ENUM ('FAMILY', 'ROMANTIC', 'FRIENDLY', 'PARTNER', 'HIERARCHY', 'CLIENT_DEFENSE', 'MEMBERSHIP', 'PROPERTY', 'VEHICLE_USE', 'LOCATION', 'RIVALRY', 'FINANCIAL', 'OBSERVATION');

-- CreateEnum
CREATE TYPE "LedgerCertainty" AS ENUM ('CONFIRMED', 'RUMOR');

-- CreateEnum
CREATE TYPE "LedgerAlertLevel" AS ENUM ('NONE', 'WATCH', 'CRITICAL');

-- CreateTable
CREATE TABLE "LedgerEdge" (
    "id" TEXT NOT NULL,
    "fromKind" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toKind" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "category" "LedgerEdgeCategory" NOT NULL DEFAULT 'OBSERVATION',
    "label" TEXT,
    "certainty" "LedgerCertainty" NOT NULL DEFAULT 'CONFIRMED',
    "alertLevel" "LedgerAlertLevel" NOT NULL DEFAULT 'NONE',
    "observationsJson" JSONB,
    "observationCount" INTEGER NOT NULL DEFAULT 1,
    "backfillKey" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LedgerEdge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerNodeProfile" (
    "nodeKey" TEXT NOT NULL,
    "territoryColor" TEXT,
    "territoryEnabled" BOOLEAN NOT NULL DEFAULT false,
    "alertLevel" "LedgerAlertLevel" NOT NULL DEFAULT 'NONE',
    "linkedClientRecordId" TEXT,
    "linkedOrganizationId" TEXT,
    "linkedMatterId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LedgerNodeProfile_pkey" PRIMARY KEY ("nodeKey")
);

-- CreateTable
CREATE TABLE "LedgerMeta" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "backfillVersion" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "LedgerMeta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LedgerEdge_backfillKey_key" ON "LedgerEdge"("backfillKey");

-- CreateIndex
CREATE INDEX "LedgerEdge_fromKind_fromId_idx" ON "LedgerEdge"("fromKind", "fromId");

-- CreateIndex
CREATE INDEX "LedgerEdge_toKind_toId_idx" ON "LedgerEdge"("toKind", "toId");

-- CreateIndex
CREATE INDEX "LedgerEdge_category_idx" ON "LedgerEdge"("category");

-- CreateIndex
CREATE INDEX "LedgerEdge_updatedAt_idx" ON "LedgerEdge"("updatedAt");

-- CreateIndex
CREATE INDEX "LedgerNodeProfile_linkedClientRecordId_idx" ON "LedgerNodeProfile"("linkedClientRecordId");

-- CreateIndex
CREATE INDEX "LedgerNodeProfile_linkedMatterId_idx" ON "LedgerNodeProfile"("linkedMatterId");

-- AddForeignKey
ALTER TABLE "LedgerEdge" ADD CONSTRAINT "LedgerEdge_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerNodeProfile" ADD CONSTRAINT "LedgerNodeProfile_linkedClientRecordId_fkey" FOREIGN KEY ("linkedClientRecordId") REFERENCES "ClientRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerNodeProfile" ADD CONSTRAINT "LedgerNodeProfile_linkedOrganizationId_fkey" FOREIGN KEY ("linkedOrganizationId") REFERENCES "EmployerOrganization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerNodeProfile" ADD CONSTRAINT "LedgerNodeProfile_linkedMatterId_fkey" FOREIGN KEY ("linkedMatterId") REFERENCES "Matter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "LedgerMeta" ("id", "backfillVersion") VALUES ('singleton', 0) ON CONFLICT DO NOTHING;
