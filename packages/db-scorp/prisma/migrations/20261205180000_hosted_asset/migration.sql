-- CreateEnum
CREATE TYPE "HostedAssetSource" AS ENUM ('FILE', 'URL', 'PASTE');

-- CreateTable
CREATE TABLE "HostedAsset" (
    "id" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "label" TEXT,
    "originalName" TEXT,
    "source" "HostedAssetSource" NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HostedAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HostedAsset_uploadedById_idx" ON "HostedAsset"("uploadedById");

-- CreateIndex
CREATE INDEX "HostedAsset_createdAt_idx" ON "HostedAsset"("createdAt");

-- AddForeignKey
ALTER TABLE "HostedAsset" ADD CONSTRAINT "HostedAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
