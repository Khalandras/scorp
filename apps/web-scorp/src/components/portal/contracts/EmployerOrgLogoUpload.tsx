"use client";

import { EmployerOrgImageUpload } from "@/components/portal/contracts/EmployerOrgImageUpload";

export function EmployerOrgLogoUpload({
  orgId,
  hasLogo,
  logoVersion,
}: {
  orgId: string;
  hasLogo: boolean;
  logoVersion?: string | null;
}) {
  const previewUrl = hasLogo
    ? `/api/portal/employer-orgs/${orgId}/logo${logoVersion ? `?v=${encodeURIComponent(logoVersion)}` : ""}`
    : null;

  return (
    <EmployerOrgImageUpload
      orgId={orgId}
      kind="logo"
      hasImage={hasLogo}
      previewUrl={previewUrl}
      fieldName="logo"
      chooseLabel="Choisir logo"
      hint={`Logo sur les CDI ${hasLogo ? "(enregistré)" : "(aucun, marque cabinet par défaut)"}`}
    />
  );
}