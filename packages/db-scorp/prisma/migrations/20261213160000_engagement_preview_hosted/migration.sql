ALTER TABLE "ClientEngagement" ADD COLUMN "hostedAssetId" TEXT;

CREATE TABLE "ClientEngagementPreviewInvite" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClientEngagementPreviewInvite_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClientEngagement_hostedAssetId_key" ON "ClientEngagement"("hostedAssetId");
CREATE UNIQUE INDEX "ClientEngagementPreviewInvite_token_key" ON "ClientEngagementPreviewInvite"("token");
CREATE INDEX "ClientEngagementPreviewInvite_engagementId_idx" ON "ClientEngagementPreviewInvite"("engagementId");

ALTER TABLE "ClientEngagement" ADD CONSTRAINT "ClientEngagement_hostedAssetId_fkey" FOREIGN KEY ("hostedAssetId") REFERENCES "HostedAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClientEngagementPreviewInvite" ADD CONSTRAINT "ClientEngagementPreviewInvite_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "ClientEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClientEngagementPreviewInvite" ADD CONSTRAINT "ClientEngagementPreviewInvite_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
