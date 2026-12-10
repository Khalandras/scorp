-- AlterTable
ALTER TABLE "ModerationLog" ADD COLUMN "acknowledgedAt" TIMESTAMP(3),
ADD COLUMN "acknowledgedByUserId" TEXT;

-- CreateIndex
CREATE INDEX "ModerationLog_action_acknowledgedAt_idx" ON "ModerationLog"("action", "acknowledgedAt");

-- AddForeignKey
ALTER TABLE "ModerationLog" ADD CONSTRAINT "ModerationLog_acknowledgedByUserId_fkey" FOREIGN KEY ("acknowledgedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
