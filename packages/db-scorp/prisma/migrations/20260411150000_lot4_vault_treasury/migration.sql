CREATE TYPE "EngagementInstallmentStatus" AS ENUM ('DUE', 'PAID', 'OVERDUE');
CREATE TYPE "VaultAnchorType" AS ENUM ('CLIENT_RECORD', 'ORG', 'MATTER');

CREATE TABLE "EngagementInstallment" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3),
    "amountCents" INTEGER,
    "percent" DECIMAL(5,2),
    "inKindDescription" TEXT,
    "status" "EngagementInstallmentStatus" NOT NULL DEFAULT 'DUE',
    "paidAt" TIMESTAMP(3),
    "markedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EngagementInstallment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentReceipt" (
    "id" TEXT NOT NULL,
    "installmentId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "generatedByUserId" TEXT NOT NULL,
    CONSTRAINT "PaymentReceipt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VaultIndex" (
    "id" TEXT NOT NULL,
    "anchorType" "VaultAnchorType" NOT NULL,
    "anchorId" TEXT NOT NULL,
    "documentKind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "storageKey" TEXT,
    "jpegUrl" TEXT,
    "sourceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VaultIndex_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PaymentReceipt_installmentId_key" ON "PaymentReceipt"("installmentId");
CREATE INDEX "EngagementInstallment_engagementId_idx" ON "EngagementInstallment"("engagementId");
CREATE INDEX "EngagementInstallment_status_dueAt_idx" ON "EngagementInstallment"("status", "dueAt");
CREATE INDEX "VaultIndex_anchorType_anchorId_createdAt_idx" ON "VaultIndex"("anchorType", "anchorId", "createdAt");

ALTER TABLE "EngagementInstallment" ADD CONSTRAINT "EngagementInstallment_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "ClientEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PaymentReceipt" ADD CONSTRAINT "PaymentReceipt_installmentId_fkey" FOREIGN KEY ("installmentId") REFERENCES "EngagementInstallment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
