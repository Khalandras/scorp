import { readContractAssetDataUrl } from "@/lib/contracts/content-loader";
import {
  buildFontFaceCss,
  cssFontFamily,
  escapeHtml,
  renderTypographicSignature,
} from "@/lib/contracts/contract-signature-html";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";
import { interpolateLegalActTemplate } from "@/lib/legal-acts/legal-act-interpolate";
import {
  buildLegalBasisBlock,
  expandProcedureActBody,
  type ProcedureActParams,
} from "@/lib/legal-acts/legal-act-expand";
import { getLegalActTemplate, readLegalActMarkdown } from "@/lib/legal-acts/legal-act-registry";

const WRAPPER_CSS = `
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
.client-sig .signature-script { font-size: 22px; display: block; margin: 8px 0; }
.master-sig .signature-script { font-size: 20px; }
.master-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; }
.approval { margin-top: 6px; font-style: italic; }
`;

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
};

export function renderProcedureActHtml(input: RenderProcedureActInput): string {
  const template = getLegalActTemplate(input.templateKey);
  const params = input.params;
  const modules = { ...(params.modules ?? {}) };

  const expandedBody = expandProcedureActBody(input.templateKey, params);
  const legalBasisBlock = buildLegalBasisBlock(input.templateKey, params);

  const tamponUrl = readContractAssetDataUrl("tampon-scorp.png", "image/png");
  const clientSignatureHtml = clientSignatureBlock(params, modules);
  const captionName =
    String(params.clientSignatoryName ?? "").trim() ||
    String(params.clientDisplayName ?? "").trim();
  const fontCss = buildFontFaceCss({ signatureFamilies: signatureFontFamilies(params, modules) });

  const headerBlock = interpolateLegalActTemplate(
    readLegalActMarkdown("blocks/header.md"),
    {
      matterDossierLine: matterDossierLine(params),
      clientDisplayName: escapeHtml(String(params.clientDisplayName ?? "—")),
      actDate: escapeHtml(String(params.actDate ?? "")),
      attorneyName: escapeHtml(String(params.attorneyName ?? "Cabinet S·CORP.")),
      recipientLabel: escapeHtml(String(params.recipientLabel ?? "Autorité compétente")),
    },
    modules,
  );

  const signaturesBlock = interpolateLegalActTemplate(
    readLegalActMarkdown("blocks/signatures.md"),
    {
      actDate: escapeHtml(String(params.actDate ?? "")),
      clientSignatoryCaption: escapeHtml(captionName),
      clientSignatureHtml,
      attorneySignatureHtml: input.attorneySignatureHtml ?? "",
      tamponUrl,
    },
    modules,
  );

  const bodyMd = interpolateLegalActTemplate(
    readLegalActMarkdown(template.markdownFile),
    {
      headerBlock,
      documentTitle: escapeHtml(template.documentTitle),
      legalBasisBlock,
      expandedBody,
      signaturesBlock,
    },
    modules,
  );

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<meta name="scorp-raster-profile" content="discord-act" />
<style>${fontCss}
${WRAPPER_CSS}</style></head><body>${bodyMd}</body></html>`;
}

export function buildProcedureActDiscordMemo(input: {
  title: string;
  matterNumber?: string;
  recipientLabel?: string;
  templateKey: string;
  pageUrls: string[];
}): string {
  const lines = [
    `## ${input.title}`,
    input.matterNumber ? `Dossier **${input.matterNumber}**` : "",
    input.recipientLabel ? `Destinataire : **${input.recipientLabel}**` : "",
    "",
  ].filter(Boolean);
  if (input.pageUrls[0]) lines.push(`[Planche 1](${input.pageUrls[0]})`);
  lines.push("", "_S·CORP. · Los Santos, San Andreas_");
  return lines.join("\n");
}

export function enrichParamsWithActContext(
  params: ProcedureActParams,
  act: { legalCorpusKey?: string | null; recipientLabel?: string | null; matter?: { number: string; title: string } | null },
): ProcedureActParams {
  const out = { ...params };
  if (!out.legalCorpusKey && act.legalCorpusKey) out.legalCorpusKey = act.legalCorpusKey;
  if (act.matter) {
    out.matterNumber = out.matterNumber ?? act.matter.number;
    out.matterTitle = out.matterTitle ?? act.matter.title;
  }
  if (act.recipientLabel) out.recipientLabel = act.recipientLabel;
  return out;
}