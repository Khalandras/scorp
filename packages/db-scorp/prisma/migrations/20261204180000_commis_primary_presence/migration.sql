-- AlterTable
ALTER TABLE "CommisPresence" ADD COLUMN "primaryPresenceId" TEXT;

-- CreateIndex
CREATE INDEX "CommisPresence_primaryPresenceId_idx" ON "CommisPresence"("primaryPresenceId");

-- AddForeignKey
ALTER TABLE "CommisPresence" ADD CONSTRAINT "CommisPresence_primaryPresenceId_fkey" FOREIGN KEY ("primaryPresenceId") REFERENCES "CommisPresence"("id") ON DELETE CASCADE ON UPDATE CASCADE;
