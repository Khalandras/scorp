-- AlterTable
ALTER TABLE "EmploymentContract" ADD COLUMN "employeeInviteToken" TEXT,
ADD COLUMN "employeeInviteExpiresAt" TIMESTAMP(3),
ADD COLUMN "employeeInviteSubmittedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "EmploymentContract_employeeInviteToken_key" ON "EmploymentContract"("employeeInviteToken");
