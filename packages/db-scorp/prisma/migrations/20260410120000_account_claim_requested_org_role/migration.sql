-- AlterTable
ALTER TABLE "AccountClaimRequest" ADD COLUMN "requestedOrgRole" "OrgRole";

-- CreateIndex
CREATE INDEX "AccountClaimRequest_employerOrgId_status_requestedOrgRole_idx" ON "AccountClaimRequest"("employerOrgId", "status", "requestedOrgRole");

-- CreateIndex
CREATE INDEX "AccountClaimRequest_status_kind_requestedOrgRole_idx" ON "AccountClaimRequest"("status", "kind", "requestedOrgRole");
