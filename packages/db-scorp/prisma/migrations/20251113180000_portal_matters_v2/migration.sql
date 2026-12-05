-- CreateEnum
CREATE TYPE "MatterOrigin" AS ENUM ('COMMIS_OFFICE', 'RETAINER', 'REFERRAL', 'INTERNAL', 'OTHER');

-- CreateEnum
CREATE TYPE "MatterStatus" AS ENUM ('OPEN', 'SUSPENDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "AssignmentRole" AS ENUM ('LEAD', 'ASSOCIATE', 'REVIEWER');

-- CreateTable
CREATE TABLE "ClientRecord" (
    "id" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "phoneRp" TEXT,
    "notes" TEXT,
    "linkedUserId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatterAssignment" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "AssignmentRole" NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedById" TEXT,

    CONSTRAINT "MatterAssignment_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Matter" ADD COLUMN     "clientRecordId" TEXT,
ADD COLUMN     "origin" "MatterOrigin" NOT NULL DEFAULT 'OTHER',
ADD COLUMN     "status" "MatterStatus" NOT NULL DEFAULT 'OPEN',
ADD COLUMN     "procedureHint" TEXT,
ADD COLUMN     "nextDeadlineAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "ClientRecord_displayName_idx" ON "ClientRecord"("displayName");

-- CreateIndex
CREATE INDEX "ClientRecord_linkedUserId_idx" ON "ClientRecord"("linkedUserId");

-- CreateIndex
CREATE INDEX "MatterAssignment_userId_idx" ON "MatterAssignment"("userId");

-- CreateIndex
CREATE INDEX "MatterAssignment_matterId_idx" ON "MatterAssignment"("matterId");

-- CreateIndex
CREATE UNIQUE INDEX "MatterAssignment_matterId_userId_key" ON "MatterAssignment"("matterId", "userId");

-- CreateIndex
CREATE INDEX "Matter_clientRecordId_idx" ON "Matter"("clientRecordId");

-- CreateIndex
CREATE INDEX "Matter_origin_idx" ON "Matter"("origin");

-- CreateIndex
CREATE INDEX "Matter_status_idx" ON "Matter"("status");

-- AddForeignKey
ALTER TABLE "ClientRecord" ADD CONSTRAINT "ClientRecord_linkedUserId_fkey" FOREIGN KEY ("linkedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientRecord" ADD CONSTRAINT "ClientRecord_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Matter" ADD CONSTRAINT "Matter_clientRecordId_fkey" FOREIGN KEY ("clientRecordId") REFERENCES "ClientRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatterAssignment" ADD CONSTRAINT "MatterAssignment_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatterAssignment" ADD CONSTRAINT "MatterAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatterAssignment" ADD CONSTRAINT "MatterAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
