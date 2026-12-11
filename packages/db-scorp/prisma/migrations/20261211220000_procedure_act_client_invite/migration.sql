-- AlterTable
ALTER TABLE "ProcedureAct" ADD COLUMN     "clientInviteToken" TEXT,
ADD COLUMN     "clientInviteExpiresAt" TIMESTAMP(3),
ADD COLUMN     "clientInviteLastAt" TIMESTAMP(3),
ADD COLUMN     "clientContributeClosedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "ProcedureAct_clientInviteToken_key" ON "ProcedureAct"("clientInviteToken");
