ALTER TABLE "EmploymentContract" ADD COLUMN "hostedAssetIdFiche" TEXT;
ALTER TABLE "EmploymentContract" ADD COLUMN "hostedAssetIdFull" TEXT;

ALTER TABLE "InterOrgAgreement" ADD COLUMN "hostedAssetIdFull" TEXT;

CREATE UNIQUE INDEX "EmploymentContract_hostedAssetIdFiche_key" ON "EmploymentContract"("hostedAssetIdFiche");
CREATE UNIQUE INDEX "EmploymentContract_hostedAssetIdFull_key" ON "EmploymentContract"("hostedAssetIdFull");
CREATE UNIQUE INDEX "InterOrgAgreement_hostedAssetIdFull_key" ON "InterOrgAgreement"("hostedAssetIdFull");

ALTER TABLE "EmploymentContract" ADD CONSTRAINT "EmploymentContract_hostedAssetIdFiche_fkey" FOREIGN KEY ("hostedAssetIdFiche") REFERENCES "HostedAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EmploymentContract" ADD CONSTRAINT "EmploymentContract_hostedAssetIdFull_fkey" FOREIGN KEY ("hostedAssetIdFull") REFERENCES "HostedAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "InterOrgAgreement" ADD CONSTRAINT "InterOrgAgreement_hostedAssetIdFull_fkey" FOREIGN KEY ("hostedAssetIdFull") REFERENCES "HostedAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
