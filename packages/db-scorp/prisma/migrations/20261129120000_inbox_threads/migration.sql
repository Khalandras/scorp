-- CreateEnum
CREATE TYPE "InboxSubjectKind" AS ENUM ('GENERAL', 'URGENCE', 'PIECE', 'DOSSIER', 'CONTRAT', 'FACTURATION');

-- CreateEnum
CREATE TYPE "InboxThreadStatus" AS ENUM ('OPEN', 'WAITING_CLIENT', 'WAITING_CABINET', 'CLOSED');

-- CreateEnum
CREATE TYPE "InboxThreadSource" AS ENUM ('PUBLIC_FORM', 'PORTAL');

-- CreateEnum
CREATE TYPE "InboxMessageVisibility" AS ENUM ('CLIENT', 'INTERNAL_NOTE');

-- CreateTable
CREATE TABLE "InboxThread" (
    "id" TEXT NOT NULL,
    "subjectKind" "InboxSubjectKind" NOT NULL DEFAULT 'GENERAL',
    "title" TEXT NOT NULL,
    "status" "InboxThreadStatus" NOT NULL DEFAULT 'OPEN',
    "source" "InboxThreadSource" NOT NULL,
    "clientUserId" TEXT,
    "clientRecordId" TEXT,
    "organizationId" TEXT,
    "matterId" TEXT,
    "assignedToUserId" TEXT,
    "publicSenderName" TEXT,
    "publicSenderContact" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "InboxThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InboxMessage" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "visibility" "InboxMessageVisibility" NOT NULL DEFAULT 'CLIENT',
    "authorUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InboxMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InboxAttachment" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,

    CONSTRAINT "InboxAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InboxThread_status_idx" ON "InboxThread"("status");
CREATE INDEX "InboxThread_assignedToUserId_idx" ON "InboxThread"("assignedToUserId");
CREATE INDEX "InboxThread_clientUserId_idx" ON "InboxThread"("clientUserId");
CREATE INDEX "InboxThread_matterId_idx" ON "InboxThread"("matterId");
CREATE INDEX "InboxThread_organizationId_idx" ON "InboxThread"("organizationId");
CREATE INDEX "InboxThread_clientRecordId_idx" ON "InboxThread"("clientRecordId");
CREATE INDEX "InboxThread_updatedAt_idx" ON "InboxThread"("updatedAt");
CREATE INDEX "InboxMessage_threadId_idx" ON "InboxMessage"("threadId");
CREATE INDEX "InboxMessage_createdAt_idx" ON "InboxMessage"("createdAt");
CREATE INDEX "InboxAttachment_messageId_idx" ON "InboxAttachment"("messageId");

-- AddForeignKey
ALTER TABLE "InboxThread" ADD CONSTRAINT "InboxThread_clientUserId_fkey" FOREIGN KEY ("clientUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InboxThread" ADD CONSTRAINT "InboxThread_clientRecordId_fkey" FOREIGN KEY ("clientRecordId") REFERENCES "ClientRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InboxThread" ADD CONSTRAINT "InboxThread_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "EmployerOrganization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InboxThread" ADD CONSTRAINT "InboxThread_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InboxThread" ADD CONSTRAINT "InboxThread_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InboxMessage" ADD CONSTRAINT "InboxMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "InboxThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InboxMessage" ADD CONSTRAINT "InboxMessage_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InboxAttachment" ADD CONSTRAINT "InboxAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "InboxMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
