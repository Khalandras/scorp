import { buildFontFaceCss } from "@/lib/contracts/contract-signature-html";
import { readContractAssetDataUrl } from "@/lib/contracts/content-loader";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import { legalActReference } from "@/lib/legal-acts/legal-act-date";
import { buildLegalBasisBlock } from "@/lib/legal-acts/legal-act-legal-basis";
import {
  renderProcedureActHtmlFromBlocks,
  type LegalActRenderBlocks,
} from "@/lib/legal-acts/legal-act-render-core";
import { getLegalActTemplate, readLegalActMarkdown } from "@/lib/legal-acts/legal-act-registry";

function signatureFontFamilies(params: ProcedureActParams, modules: Record<string, boolean>): string[] {
  const families: string[] = [];
  if (modules.client_signature || modules.double_signature) {
    const f = String(params.clientSignatureFont ?? "Caveat").trim() || "Caveat";
    families.push(f);
  }
  const catalog = loadSignatureFontCatalog();
  for (const e of catalog.slice(0, 3)) families.push(e.family);
  return [...new Set(families)];
}

export type RenderProcedureActInput = {
  templateKey: string;
  params: ProcedureActParams;
  attorneySignatureHtml?: string;
  actTitle?: string | null;
  isDraftPreview?: boolean;
};

export function loadLegalActRenderBlocks(templateKey: string): LegalActRenderBlocks {
  const template = getLegalActTemplate(templateKey);
  return {
    headerMd: readLegalActMarkdown("blocks/header.md"),
    signaturesMd: readLegalActMarkdown("blocks/signatures.md"),
    bodyMd: readLegalActMarkdown(template.markdownFile),
    tamponUrl: readContractAssetDataUrl("tampon-scorp.png", "image/png"),
  };
}

export function renderProcedureActHtml(input: RenderProcedureActInput): string {
  const template = getLegalActTemplate(input.templateKey);
  const blocks = loadLegalActRenderBlocks(input.templateKey);
  const modules = { ...(input.params.modules ?? {}) };
  return renderProcedureActHtmlFromBlocks({
    template,
    templateKey: input.templateKey,
    params: input.params,
    blocks,
    attorneySignatureHtml: input.attorneySignatureHtml,
    legalBasisOverride: buildLegalBasisBlock(input.templateKey, input.params),
    fontFaceCss: buildFontFaceCss({ signatureFamilies: signatureFontFamilies(input.params, modules) }),
    actTitle: input.actTitle,
    isDraftPreview: input.isDraftPreview,
  });
}

export function buildProcedureActDiscordMemo(input: {
  title: string;
  matterNumber?: string;
  recipientLabel?: string;
  templateKey: string;
  pageUrls: string[];
  printerUrl?: string | null;
}): string {
  const lines = [
    `## ${input.title}`,
    input.matterNumber ? `Dossier **${input.matterNumber}**` : "",
    input.recipientLabel ? `Destinataire : **${input.recipientLabel}**` : "",
    "",
  ].filter(Boolean);
  const docUrl = input.pageUrls[0];
  if (input.printerUrl?.trim()) lines.push(`Imprimante : ${input.printerUrl.trim()}`);
  if (docUrl) lines.push(`[Document JPEG](${docUrl})`);
  lines.push("", "_S·CORP. · Los Santos, San Andreas_");
  return lines.join("\n");
}

export function enrichParamsWithActContext(
  params: ProcedureActParams,
  act: { id?: string; createdAt?: Date; legalCorpusKey?: string | null; recipientLabel?: string | null; matter?: { number: string; title: string } | null },
): ProcedureActParams {
  const out = { ...params };
  if (act.id && act.createdAt) out.actReference = legalActReference({ id: act.id, createdAt: act.createdAt });
  if (!out.legalCorpusKey && act.legalCorpusKey) out.legalCorpusKey = act.legalCorpusKey;
  if (act.matter) {
    out.matterNumber = out.matterNumber ?? act.matter.number;
    out.matterTitle = out.matterTitle ?? act.matter.title;
  }
  if (act.recipientLabel && out.recipientLabel === undefined) out.recipientLabel = act.recipientLabel;
  return out;
}

export type { ProcedureActParams };