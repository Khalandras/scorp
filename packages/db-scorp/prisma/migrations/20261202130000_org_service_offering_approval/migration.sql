-- CreateEnum
CREATE TYPE "OrgServiceOfferingApprovalStatus" AS ENUM ('DRAFT', 'PENDING_CABINET', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "OrgServiceOffering" ADD COLUMN "approvalStatus" "OrgServiceOfferingApprovalStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN "submittedAt" TIMESTAMP(3),
ADD COLUMN "approvedAt" TIMESTAMP(3),
ADD COLUMN "approvedByUserId" TEXT,
ADD COLUMN "rejectionNote" TEXT;

UPDATE "OrgServiceOffering" SET "approvalStatus" = 'APPROVED' WHERE "active" = true;

-- CreateIndex
CREATE INDEX "OrgServiceOffering_approvalStatus_idx" ON "OrgServiceOffering"("approvalStatus");

-- AddForeignKey
ALTER TABLE "OrgServiceOffering" ADD CONSTRAINT "OrgServiceOffering_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
