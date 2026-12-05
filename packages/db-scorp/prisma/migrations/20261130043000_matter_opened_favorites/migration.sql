-- AlterTable
ALTER TABLE "Matter" ADD COLUMN "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Matter" SET "openedAt" = "createdAt";

CREATE INDEX "Matter_openedAt_idx" ON "Matter"("openedAt");

-- CreateTable
CREATE TABLE "MatterUserFavorite" (
    "userId" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatterUserFavorite_pkey" PRIMARY KEY ("userId","matterId")
);

CREATE INDEX "MatterUserFavorite_userId_idx" ON "MatterUserFavorite"("userId");
CREATE INDEX "MatterUserFavorite_matterId_idx" ON "MatterUserFavorite"("matterId");

ALTER TABLE "MatterUserFavorite" ADD CONSTRAINT "MatterUserFavorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatterUserFavorite" ADD CONSTRAINT "MatterUserFavorite_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "Matter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
