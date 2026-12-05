-- CreateEnum
CREATE TYPE "EmploymentContractStatus" AS ENUM ('DRAFT', 'FINAL');

-- CreateEnum
CREATE TYPE "EmployerKind" AS ENUM ('PRESET', 'ORGANIZATION');

-- CreateEnum
CREATE TYPE "EmployerOrganizationStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateTable
CREATE TABLE "EmployerOrganization" (
    "id" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "addressRp" TEXT NOT NULL,
    "defaultSectorId" TEXT NOT NULL,
    "representativeName" TEXT NOT NULL,
    "ownerUserId" TEXT NOT NULL,
    "clientRecordId" TEXT,
    "status" "EmployerOrganizationStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmployerOrganization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmploymentContract" (
    "id" TEXT NOT NULL,
    "status" "EmploymentContractStatus" NOT NULL DEFAULT 'DRAFT',
    "employerKind" "EmployerKind" NOT NULL,
    "employerPresetId" TEXT,
    "employerOrganizationId" TEXT,
    "ownerUserId" TEXT NOT NULL,
    "payloadJson" JSONB NOT NULL,
    "sectorId" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "employeeDisplayName" TEXT NOT NULL,
    "weeklyAmount" INTEGER,
    "trialEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdByUserId" TEXT NOT NULL,
    "finalizedAt" TIMESTAMP(3),
    "pdfStorageKey" TEXT,
    "parentContractId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmploymentContract_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EmployerOrganization_ownerUserId_idx" ON "EmployerOrganization"("ownerUserId");
CREATE INDEX "EmployerOrganization_status_idx" ON "EmployerOrganization"("status");
CREATE INDEX "EmploymentContract_status_idx" ON "EmploymentContract"("status");
CREATE INDEX "EmploymentContract_createdByUserId_idx" ON "EmploymentContract"("createdByUserId");
CREATE INDEX "EmploymentContract_ownerUserId_idx" ON "EmploymentContract"("ownerUserId");
CREATE INDEX "EmploymentContract_employeeDisplayName_idx" ON "EmploymentContract"("employeeDisplayName");
CREATE INDEX "EmploymentContract_employerOrganizationId_idx" ON "EmploymentContract"("employerOrganizationId");

ALTER TABLE "EmployerOrganization" ADD CONSTRAINT "EmployerOrganization_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmployerOrganization" ADD CONSTRAINT "EmployerOrganization_clientRecordId_fkey" FOREIGN KEY ("clientRecordId") REFERENCES "ClientRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EmploymentContract" ADD CONSTRAINT "EmploymentContract_employerOrganizationId_fkey" FOREIGN KEY ("employerOrganizationId") REFERENCES "EmployerOrganization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmploymentContract" ADD CONSTRAINT "EmploymentContract_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmploymentContract" ADD CONSTRAINT "EmploymentContract_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmploymentContract" ADD CONSTRAINT "EmploymentContract_parentContractId_fkey" FOREIGN KEY ("parentContractId") REFERENCES "EmploymentContract"("id") ON DELETE SET NULL ON UPDATE CASCADE;
