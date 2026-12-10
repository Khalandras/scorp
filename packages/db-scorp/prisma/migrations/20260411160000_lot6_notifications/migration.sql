CREATE TABLE "PortalNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "href" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PortalNotification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PortalNotification_userId_readAt_createdAt_idx" ON "PortalNotification"("userId", "readAt", "createdAt");
ALTER TABLE "PortalNotification" ADD CONSTRAINT "PortalNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
