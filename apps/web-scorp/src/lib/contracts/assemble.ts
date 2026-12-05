import { renderContractDocument, markdownFromSections } from "@/lib/contracts/render-document";
import { normalizeContractPay } from "@/lib/contracts/enrich-payload";
import type { ContractPayload } from "@/lib/contracts/types";

export type AssembledContract = {
  html: string;
  markdown: string;
  plainSections: { title: string; body: string }[];
};

export function assembleContract(
  payload: ContractPayload,
  options?: { contractId?: string; docStatus?: "DRAFT" | "FINAL"; presetId?: string },
): AssembledContract {
  const normalized = normalizeContractPay(payload);
  const docInput = {
    payload: normalized,
    presetId: options?.presetId ?? "certified-full",
    docStatus: options?.docStatus ?? "DRAFT",
    contractId: options?.contractId,
  };
  const markdown = markdownFromSections(docInput);
  const html = renderContractDocument(docInput);
  const plainSections = markdown.split("\n\n").map((text) => {
    const titleMatch = text.match(/^##\s+(.+)$/m);
    return {
      title: titleMatch?.[1] ?? "Section",
      body: text.replace(/^##\s+.+\n?/m, "").trim(),
    };
  });
  return { html, markdown, plainSections };
}