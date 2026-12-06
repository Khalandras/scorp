-- CreateTable
CREATE TABLE "HostedFolder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HostedFolder_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "HostedAsset" ADD COLUMN "folderId" TEXT;

-- CreateIndex
CREATE INDEX "HostedFolder_parentId_idx" ON "HostedFolder"("parentId");

-- CreateIndex
CREATE INDEX "HostedAsset_folderId_idx" ON "HostedAsset"("folderId");

-- AddForeignKey
ALTER TABLE "HostedFolder" ADD CONSTRAINT "HostedFolder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "HostedFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HostedAsset" ADD CONSTRAINT "HostedAsset_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "HostedFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
