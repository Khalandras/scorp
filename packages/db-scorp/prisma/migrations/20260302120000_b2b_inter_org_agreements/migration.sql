-- CreateEnum
CREATE TYPE "InterOrgAgreementStatus" AS ENUM ('DRAFT', 'PENDING_COUNTERPARTY', 'COUNTERPARTY_ACCEPTED', 'REJECTED_BY_B', 'PENDING_CABINET', 'ACTIVE', 'REJECTED_BY_CABINET', 'CANCELLED');

-- AlterEnum
ALTER TYPE "PortalInviteKind" ADD VALUE 'ORG_B2B_SIGNER';

-- CreateTable
CREATE TABLE "OrgServiceOffering" (
    "id" TEXT NOT NULL,
    "employerOrganizationId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "unitPrice" INTEGER NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'forfait',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrgServiceOffering_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterOrgAgreement" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "templateId" TEXT NOT NULL DEFAULT 'convention_cadre',
    "status" "InterOrgAgreementStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "authorOrgId" TEXT NOT NULL,
    "counterpartyOrgId" TEXT NOT NULL,
    "payerOrgId" TEXT NOT NULL,
    "sectorId" TEXT NOT NULL,
    "paramsJson" JSONB NOT NULL,
    "selectedOfferingsJson" JSONB NOT NULL DEFAULT '[]',
    "pdfStorageKey" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "updatedByUserId" TEXT,
    "sentAt" TIMESTAMP(3),
    "counterpartyAcceptedAt" TIMESTAMP(3),
    "counterpartyRejectedAt" TIMESTAMP(3),
    "submittedToCabinetAt" TIMESTAMP(3),
    "cabinetDecidedAt" TIMESTAMP(3),
    "cabinetDecisionNote" TEXT,
    "cabinetDecidedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterOrgAgreement_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "PortalInvite" ADD COLUMN "interOrgAgreementId" TEXT,
ADD COLUMN "metadataJson" JSONB NOT NULL DEFAULT '{}';

-- CreateIndex
CREATE UNIQUE INDEX "InterOrgAgreement_reference_key" ON "InterOrgAgreement"("reference");

-- CreateIndex
CREATE INDEX "OrgServiceOffering_employerOrganizationId_idx" ON "OrgServiceOffering"("employerOrganizationId");

-- CreateIndex
CREATE INDEX "OrgServiceOffering_employerOrganizationId_active_idx" ON "OrgServiceOffering"("employerOrganizationId", "active");

-- CreateIndex
CREATE INDEX "InterOrgAgreement_status_idx" ON "InterOrgAgreement"("status");

-- CreateIndex
CREATE INDEX "InterOrgAgreement_authorOrgId_idx" ON "InterOrgAgreement"("authorOrgId");

-- CreateIndex
CREATE INDEX "InterOrgAgreement_counterpartyOrgId_idx" ON "InterOrgAgreement"("counterpartyOrgId");

-- CreateIndex
CREATE INDEX "InterOrgAgreement_createdByUserId_idx" ON "InterOrgAgreement"("createdByUserId");

-- CreateIndex
CREATE INDEX "PortalInvite_interOrgAgreementId_idx" ON "PortalInvite"("interOrgAgreementId");

-- AddForeignKey
ALTER TABLE "OrgServiceOffering" ADD CONSTRAINT "OrgServiceOffering_employerOrganizationId_fkey" FOREIGN KEY ("employerOrganizationId") REFERENCES "EmployerOrganization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_authorOrgId_fkey" FOREIGN KEY ("authorOrgId") REFERENCES "EmployerOrganization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_counterpartyOrgId_fkey" FOREIGN KEY ("counterpartyOrgId") REFERENCES "EmployerOrganization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_payerOrgId_fkey" FOREIGN KEY ("payerOrgId") REFERENCES "EmployerOrganization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_cabinetDecidedByUserId_fkey" FOREIGN KEY ("cabinetDecidedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortalInvite" ADD CONSTRAINT "PortalInvite_interOrgAgreementId_fkey" FOREIGN KEY ("interOrgAgreementId") REFERENCES "InterOrgAgreement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
