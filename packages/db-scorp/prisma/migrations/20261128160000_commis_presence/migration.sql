-- CreateEnum
CREATE TYPE "CommisActBillingStatus" AS ENUM ('PENDING', 'YES', 'NO');

-- CreateTable
CREATE TABLE "CommisPresence" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "lawyerUserId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "location" TEXT NOT NULL,
    "unitOrAgency" TEXT,
    "agentPresent" TEXT,
    "actComparution" BOOLEAN NOT NULL DEFAULT true,
    "pleaStatus" "CommisActBillingStatus" NOT NULL DEFAULT 'PENDING',
    "trialStatus" "CommisActBillingStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommisPresence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CommisPresence_matterId_idx" ON "CommisPresence"("matterId");
CREATE INDEX "CommisPresence_lawyerUserId_idx" ON "CommisPresence"("lawyerUserId");
CREATE INDEX "CommisPresence_startedAt_idx" ON "CommisPresence"("startedAt");

-- AddForeignKey
ALTER TABLE "CommisPresence" ADD CONSTRAINT "CommisPresence_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommisPresence" ADD CONSTRAINT "CommisPresence_lawyerUserId_fkey" FOREIGN KEY ("lawyerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommisPresence" ADD CONSTRAINT "CommisPresence_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
