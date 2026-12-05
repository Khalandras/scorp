"use client";

import { useRouter } from "next/navigation";
import { EmployerOrgImageUpload } from "@/components/portal/contracts/EmployerOrgImageUpload";

export function EmployerOrgSignatureUpload({
  orgId,
  hasSignature,
  signatureVersion,
}: {
  orgId: string;
  hasSignature: boolean;
  signatureVersion?: string | null;
}) {
  const router = useRouter();

  async function remove() {
    const res = await fetch(`/api/portal/employer-orgs/${orgId}/signature`, { method: "DELETE" });
    if (!res.ok) throw new Error("delete_failed");
    router.refresh();
  }

  const previewUrl = hasSignature
    ? `/api/portal/employer-orgs/${orgId}/signature${signatureVersion ? `?v=${encodeURIComponent(signatureVersion)}` : ""}`
    : null;

  return (
    <EmployerOrgImageUpload
      orgId={orgId}
      kind="signature"
      hasImage={hasSignature}
      previewUrl={previewUrl}
      fieldName="signature"
      chooseLabel="Choisir image"
      hint={`Signature représentant ${hasSignature ? "(PNG enregistrée)" : "(typo sur le nom si vide)"}`}
      onRemove={hasSignature ? remove : undefined}
      removeLabel="Repasser en signature typographique"
    />
  );
}