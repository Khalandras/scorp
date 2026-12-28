-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN "ibanPersonal" TEXT;

-- AlterTable
ALTER TABLE "EmployerOrganization" ADD COLUMN "ibanPro" TEXT;
ALTER TABLE "EmployerOrganization" ADD COLUMN "bankAccountHolder" TEXT;
