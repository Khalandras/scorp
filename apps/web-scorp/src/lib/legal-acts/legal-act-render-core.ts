import {
  cssFontFamily,
  renderTypographicSignature,
} from "@/lib/contracts/signature-script-html";
import { escapeHtml } from "@/lib/html-escape";
import {
  expandProcedureActBody,
  type ProcedureActParams,
} from "@/lib/legal-acts/legal-act-expand";
import { interpolateLegalActTemplate } from "@/lib/legal-acts/legal-act-interpolate";
import type { LegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { formatActDate } from "@/lib/legal-acts/legal-act-date";
import { legalActPartyLabel } from "@/lib/legal-acts/legal-act-sender";
import {
  buildWatermarkOverlayHtml,
  resolveWatermarkLabel,
} from "@/lib/legal-acts/legal-act-watermark";

export const LEGAL_ACT_WRAPPER_CSS = `
@page { size: 900px auto; margin: 6mm; }
html, body { width: 900px; margin: 0; padding: 12px 14px; font-family: Georgia, 'Times New Roman', serif; font-size: 11px; line-height: 1.45; color: #111; }
.act-header-prestige { border: 2px solid #1a1a1a; padding: 0; margin-bottom: 12px; }
.act-header-inner { background: linear-gradient(180deg, #0d0d0d 0%, #1c1c1c 100%); color: #f5e6c8; padding: 12px 14px; }
.cabinet-logo { font-size: 18px; font-weight: 700; letter-spacing: 0.22em; margin: 0 0 4px; color: #c9a227; }
.cabinet-line { font-size: 9px; letter-spacing: 0.06em; text-transform: uppercase; margin: 0; }
.header-rule { height: 2px; background: linear-gradient(90deg, #c9a227, #f5e6c8, #c9a227); margin: 8px 0 10px; }
.act-header-inner .meta { font-size: 10px; color: #e8dcc8; margin: 2px 0; }
.dossier-line { color: #f5e6c8; font-weight: 600; }
.meta { font-size: 10px; color: #444; margin: 2px 0; }
.recipient-box { border: 1px solid #333; padding: 8px 10px; margin: 12px 0; }
.doc-title { font-size: 14px; text-align: center; margin: 14px 0; }
.visa-block { font-size: 10px; margin: 10px 0 14px; padding: 8px 10px; border-left: 3px solid #c9a227; background: #faf8f3; }
.visa-title { font-size: 11px; font-style: normal; margin: 0 0 8px; color: #333; }
.legal-ref { margin-bottom: 8px; }
.legal-ref p { margin: 0 0 4px; }
.body h2 { font-size: 12px; margin: 12px 0 6px; }
.body h3 { font-size: 11px; margin: 10px 0 4px; }
table.grid { width: 100%; border-collapse: collapse; font-size: 10px; }
table.grid th, table.grid td { border: 1px solid #ccc; padding: 3px 5px; vertical-align: top; }
.muted { color: #555; font-size: 10px; }
.tampon { max-width: 120px; opacity: 0.9; }
.signatures { margin-top: 20px; display: flex; flex-wrap: wrap; gap: 24px; }
.sig-block { flex: 1 1 240px; min-width: 200px; }
.signature-script-wrap { min-height: 2.6em; margin: 6px 0 4px; }
.client-sig .signature-script { font-size: 22px; display: block; }
.master-sig .signature-script { font-size: 20px; display: block; }
.master-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; }
.approval { margin-top: 6px; font-style: italic; }
.act-sheet { position: relative; }
.act-watermark {
  position: absolute; left: 0; right: 0; top: 0; bottom: 0;
  pointer-events: none; user-select: none; overflow: hidden; z-index: 0;
}
.act-sheet > *:not(.act-watermark) { position: relative; z-index: 1; }
.act-watermark-text {
  position: absolute; left: 50%; top: 45%;
  transform: translate(-50%, -50%) rotate(-32deg);
  font-size: 42px; font-weight: 600; letter-spacing: 0.35em;
  color: rgba(80, 70, 60, 0.11); text-transform: uppercase;
  white-space: nowrap;
}
`;

export type LegalActRenderBlocks = {
  headerMd: string;
  signaturesMd: string;
  bodyMd: string;
  tamponUrl: string;
};

function matterDossierLine(params: ProcedureActParams): string {
  const num = String(params.matterNumber ?? "").trim();
  if (!num || num === "—") return "";
  const title = escapeHtml(String(params.matterTitle ?? ""));
  return `<p class="meta dossier-line">Dossier n° ${escapeHtml(num)} · ${title}</p>`;
}

function clientSignatureBlock(params: ProcedureActParams, modules: Record<string, boolean>): string {
  const needsClient = Boolean(modules.client_signature || modules.double_signature);
  if (!needsClient) return "";
  const name =
    String(params.clientSignatoryName ?? "").trim() ||
    String(params.clientDisplayName ?? "").trim();
  if (!name) {
    return `<p class="sig-line">_________________________</p>`;
  }
  const fontKey = String(params.clientSignatureFont ?? "Caveat").trim() || "Caveat";
  const font = cssFontFamily(fontKey);
  return renderTypographicSignature(name, font, { role: "employee" });
}

export function renderProcedureActHtmlFromBlocks(input: {
  template: LegalActTemplate;
  templateKey: string;
  params: ProcedureActParams;
  blocks: LegalActRenderBlocks;
  attorneySignatureHtml?: string;
  fontFaceCss?: string;
  legalBasisOverride?: string;
  actTitle?: string | null;
  isDraftPreview?: boolean;
}): string {
  const params = input.params;
  const modules = { ...(params.modules ?? {}) };

  const expandedBody = expandProcedureActBody(input.templateKey, params);
  const legalBasisBlock = input.legalBasisOverride ?? "";
  const clientSignatureHtml = clientSignatureBlock(params, modules);
  const captionName =
    String(params.clientSignatoryName ?? "").trim() ||
    String(params.clientDisplayName ?? "").trim();
  const fontCss = input.fontFaceCss ?? "";

  const partyLabel = legalActPartyLabel(input.templateKey, params);
  const headerBlock = interpolateLegalActTemplate(
    input.blocks.headerMd,
    {
      matterDossierLine: matterDossierLine(params),
      partyLine: partyLabel ? `${escapeHtml(partyLabel)} · ` : "",
      referenceLine: params.actReference ? ` · Réf. ${escapeHtml(String(params.actReference))}` : "",
      clientDisplayName: escapeHtml(String(params.clientDisplayName ?? "—")),
      actDate: escapeHtml(formatActDate(params.actDate)),
      attorneyName: escapeHtml(String(params.attorneyName ?? "Cabinet S·CORP.")),
      recipientLabel: escapeHtml(String(params.recipientLabel ?? "").trim() || "Autorité compétente"),
    },
    modules,
  );

  const signaturesBlock = interpolateLegalActTemplate(
    input.blocks.signaturesMd,
    {
      actDate: escapeHtml(formatActDate(params.actDate)),
      clientSignatoryCaption: escapeHtml(captionName),
      clientSignatureHtml,
      attorneySignatureHtml: input.attorneySignatureHtml ?? "",
      tamponUrl: input.blocks.tamponUrl,
    },
    modules,
  );

  const titleText =
    input.templateKey === "ecrit_libre" && input.actTitle?.trim()
      ? input.actTitle.trim()
      : input.template.documentTitle;
  const watermarkLabel = resolveWatermarkLabel(params, {
    isDraftPreview: input.isDraftPreview,
  });
  const watermarkBlock = watermarkLabel ? buildWatermarkOverlayHtml(watermarkLabel) : "";

  const innerMd = interpolateLegalActTemplate(
    input.blocks.bodyMd,
    {
      headerBlock,
      documentTitle: escapeHtml(titleText),
      legalBasisBlock,
      expandedBody,
      signaturesBlock,
    },
    modules,
  );

  const bodyMd = `<div class="act-sheet">${watermarkBlock}${innerMd}</div>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<meta name="scorp-raster-profile" content="discord-act" />
<style>${fontCss}
${LEGAL_ACT_WRAPPER_CSS}</style></head><body>${bodyMd}</body></html>`;
}