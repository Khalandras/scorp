import type { EmploymentContract } from "@khalandras/db-scorp";
import { payloadFromJson } from "@/lib/contracts/contract-db";
import { loadEmployerOrgTheme } from "@/lib/contracts/contract-theme";
import { ensureSignatureFontsOnContract } from "@/lib/contracts/ensure-signature-fonts";
import { applySignatureFontsToPayload } from "@/lib/contracts/signature-fonts";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";
import { renderContractDocument } from "@/lib/contracts/render-document";
import type { ContractPayload } from "@/lib/contracts/types";

export type RenderEmploymentContractOpts = {
  contract: Pick<
    EmploymentContract,
    "id" | "status" | "employerOrganizationId" | "employerKind" | "payloadJson"
  >;
  presetId: string;
  payloadOverride?: ContractPayload;
};

export async function renderEmploymentContractHtml(opts: RenderEmploymentContractOpts): Promise<string> {
  let contract = opts.contract;
  let payload: ContractPayload;
  if (contract.status === "FINAL" && !opts.payloadOverride) {
    contract = await ensureSignatureFontsOnContract(contract);
    payload = payloadFromJson(contract.payloadJson);
  } else {
    payload = opts.payloadOverride ?? payloadFromJson(contract.payloadJson);
    if (
      contract.status === "FINAL" &&
      (!payload.meta?.signatureFonts?.employer || !payload.meta?.signatureFonts?.employee)
    ) {
      payload = applySignatureFontsToPayload(contract.id, payload);
    }
  }

  const themeContext = await loadEmployerOrgTheme(contract.employerOrganizationId);

  let employerSignatureDataUrl: string | undefined;
  if (contract.employerOrganizationId) {
    const org = await scorpDb.employerOrganization.findUnique({
      where: { id: contract.employerOrganizationId },
      select: { representativeSignatureStorageKey: true },
    });
    const key = org?.representativeSignatureStorageKey;
    if (key) {
      const file = await readScorpMedia(key);
      if (file) employerSignatureDataUrl = `data:${file.mimeType};base64,${file.data.toString("base64")}`;
    }
  }

  return renderContractDocument({
    payload,
    presetId: opts.presetId,
    docStatus: contract.status,
    contractId: contract.id,
    employerKind: contract.employerKind,
    themeOverride: themeContext.themeOverride,
    employerLogoUrl: themeContext.employerLogoUrl,
    employerSignatureDataUrl,
  });
}