-- AlterTable
ALTER TABLE "InterOrgAgreement" ADD COLUMN "counterpartySharedAt" TIMESTAMP(3),
ADD COLUMN "counterpartySharedByUserId" TEXT;

-- AddForeignKey
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_counterpartySharedByUserId_fkey" FOREIGN KEY ("counterpartySharedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
