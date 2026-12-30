import { loadContractTheme } from "@/lib/contracts/content-loader";
import { escapeHtml, signatureFontMetaTags } from "@/lib/contracts/contract-signature-html";
import { engagementSignatureFontFamilies } from "@/lib/contracts/engagements/engagement-params-base";
import { interpolateEngagementTemplate } from "@/lib/contracts/engagements/engagement-interpolate";
import {
  buildEngagementTocHtml,
  markdownSectionsToHtml,
} from "@/lib/contracts/engagements/engagement-markdown-html";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { getTemplate, readEngagementMarkdown } from "@/lib/contracts/engagements/engagement-registry";
import { renderEngagementSignaturesBlock } from "@/lib/contracts/engagements/engagement-signatures-html";
import { engagementTemplateVars } from "@/lib/contracts/engagements/engagement-template-vars";
import { buildThemeCss } from "@/lib/contracts/render-document";
import { readContractAssetDataUrl } from "@/lib/contracts/content-loader";

export type EngagementDocumentRenderOptions = {
  engagementId?: string;
  /** HTML embarqué (iframe aperçu), pas JPEG/PDF */
  embedPreview?: boolean;
  /** Aperçu public : métadonnées dans le shell, pas la bande HUD */
  hideHud?: boolean;
  /** Filigrane brouillon sur le papier */
  draftWatermark?: boolean;
};

export function renderEngagementDocument(
  templateId: string,
  params: EngagementParams,
  opts?: EngagementDocumentRenderOptions,
): string {
  const template = getTemplate(templateId);
  const md = readEngagementMarkdown(templateId);
  const { vars, modules } = engagementTemplateVars(params, template.documentTitle);
  const interpolated = interpolateEngagementTemplate(md, vars, modules);
  const embedPreview = opts?.embedPreview === true;
  const tocHtml = embedPreview ? buildEngagementTocHtml(interpolated) : "";
  const articles = markdownSectionsToHtml(interpolated);
  const dateLabel = vars.contractDate;
  const theme = loadContractTheme();
  const ref = params.contractDate.replace(/-/g, "") + "-" + String(templateId).slice(0, 8).toUpperCase();
  const logoData = readContractAssetDataUrl("scorp-logo.svg", "image/svg+xml");
  const brandMark = logoData
    ? `<img class="hud-logo" src="${logoData}" alt="" aria-hidden="true" />`
  : `<span class="hud-wordmark">${escapeHtml(theme.brand.cabinetName)}</span>`;

  const hideHud = opts?.hideHud === true;
  const hud = hideHud
    ? ""
    : `<div class="hud-band">
  <div class="hud-brand">
    ${brandMark}
    <small>${escapeHtml(theme.brand.legalName)}</small>
  </div>
  <dl class="hud-readout">
    <dt>DOC</dt><dd>ENG</dd><br/>
    <dt>REF</dt><dd>${escapeHtml(ref)}</dd><br/>
    <dt>TPL</dt><dd>${escapeHtml(templateId)}</dd>
  </dl>
</div>`;

  const draftMark =
    opts?.draftWatermark === true
      ? `<div class="watermark-draft${embedPreview ? " watermark-draft--embed" : ""}">${escapeHtml(theme.watermarkDraft)}</div>`
      : "";

  const sigFonts = engagementSignatureFontFamilies(params);
  const css = buildThemeCss(theme, true, false, {
    engagementBody: true,
    embedPreview,
    signatureFamilies: [sigFonts.client, sigFonts.cabinet],
  });
  const sigMeta = signatureFontMetaTags(
    { employer: sigFonts.cabinet, employee: sigFonts.client },
    false,
    escapeHtml,
  );

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(template.documentTitle)} · ${escapeHtml(String(params.clientLegalName))}</title>
  <meta name="robots" content="noindex"/>
  ${sigMeta}
  <style>${css}</style>
</head>
<body>
<div class="doc">
${hud}
${draftMark}
<h1 class="doc-title">${escapeHtml(template.documentTitle)}</h1>
<p class="lead">Los Santos, ${escapeHtml(dateLabel)} · San Andreas</p>
${tocHtml}
<main>${articles}</main>
${renderEngagementSignaturesBlock(params, { engagementId: opts?.engagementId })}
</div>
</body>
</html>`;
}

/** Rétrocompat : params typés Humane. */
export function renderHumaneMandateFromEngagement(params: EngagementParams): string {
  return renderEngagementDocument("humane_labs", params);
}

export function renderEngagementHtmlFromResolved(
  templateId: string,
  params: EngagementParams,
): string {
  return renderEngagementDocument(templateId, params);
}