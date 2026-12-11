import { readContractAssetDataUrl } from "@/lib/contracts/content-loader";
import { interpolateLegalActTemplate } from "@/lib/legal-acts/legal-act-interpolate";
import {
  buildLegalBasisBlock,
  expandProcedureActBody,
  type ProcedureActParams,
} from "@/lib/legal-acts/legal-act-expand";
import { getLegalActTemplate, readLegalActMarkdown } from "@/lib/legal-acts/legal-act-registry";
import { escapeHtml } from "@/lib/contracts/contract-signature-html";

const WRAPPER_CSS = `
@page { size: 900px auto; margin: 6mm; }
html, body { width: 900px; margin: 0; padding: 12px 14px; font-family: Georgia, 'Times New Roman', serif; font-size: 11px; line-height: 1.45; color: #111; }
.cabinet-line { font-size: 10px; letter-spacing: 0.04em; text-transform: uppercase; }
.meta { font-size: 10px; color: #444; margin: 2px 0; }
.recipient-box { border: 1px solid #333; padding: 8px 10px; margin: 12px 0; }
.doc-title { font-size: 14px; text-align: center; margin: 14px 0; }
.visa { font-size: 10px; font-style: italic; }
.body h2 { font-size: 12px; margin: 12px 0 6px; }
.body h3 { font-size: 11px; margin: 10px 0 4px; }
table.grid { width: 100%; border-collapse: collapse; font-size: 10px; }
table.grid th, table.grid td { border: 1px solid #ccc; padding: 3px 5px; vertical-align: top; }
.muted { color: #555; font-size: 10px; }
.tampon { max-width: 120px; opacity: 0.9; }
.signatures { margin-top: 20px; }
`;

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
  const legalBasisBlock = buildLegalBasisBlock(modules);

  const tamponUrl = readContractAssetDataUrl("tampon-scorp.png", "image/png");

  const headerBlock = interpolateLegalActTemplate(
    readLegalActMarkdown("blocks/header.md"),
    {
      matterNumber: escapeHtml(String(params.matterNumber ?? "—")),
      matterTitle: escapeHtml(String(params.matterTitle ?? "—")),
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
      clientDisplayName: escapeHtml(String(params.clientDisplayName ?? "")),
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
      legalBasisBlock: escapeHtml(legalBasisBlock),
      expandedBody,
      signaturesBlock,
    },
    modules,
  );

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<meta name="scorp-raster-profile" content="discord-act" />
<style>${WRAPPER_CSS}</style></head><body>${bodyMd}</body></html>`;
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