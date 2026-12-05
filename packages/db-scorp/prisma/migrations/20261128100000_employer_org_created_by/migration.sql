-- AlterTable EmployerOrganization: owner optional, createdBy required
ALTER TABLE "EmployerOrganization" ADD COLUMN IF NOT EXISTS "createdByUserId" TEXT;
ALTER TABLE "EmployerOrganization" ADD COLUMN IF NOT EXISTS "patronAssignedAt" TIMESTAMP(3);
ALTER TABLE "EmployerOrganization" ADD COLUMN IF NOT EXISTS "representativeSignatureStorageKey" TEXT;

UPDATE "EmployerOrganization" SET "createdByUserId" = "ownerUserId" WHERE "createdByUserId" IS NULL;

ALTER TABLE "EmployerOrganization" ALTER COLUMN "createdByUserId" SET NOT NULL;

ALTER TABLE "EmployerOrganization" DROP CONSTRAINT IF EXISTS "EmployerOrganization_ownerUserId_fkey";
ALTER TABLE "EmployerOrganization" ALTER COLUMN "ownerUserId" DROP NOT NULL;
ALTER TABLE "EmployerOrganization" ADD CONSTRAINT "EmployerOrganization_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "EmployerOrganization" ADD CONSTRAINT "EmployerOrganization_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "EmployerOrganization_createdByUserId_idx" ON "EmployerOrganization"("createdByUserId");
CREATE INDEX IF NOT EXISTS "EmployerOrganization_clientRecordId_idx" ON "EmployerOrganization"("clientRecordId");
