import { loadContractTheme } from "@/lib/contracts/content-loader";
import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import { markdownSectionsToHtml } from "@/lib/contracts/engagements/engagement-markdown-html";
import type { B2bParams } from "@/lib/contracts/b2b/b2b-params-base";
import {
  getB2bTemplate,
  previewB2bBody,
  resolveB2bParams,
} from "@/lib/contracts/b2b/b2b-agreement-registry";
import { buildThemeCss } from "@/lib/contracts/render-document";
import { readContractAssetDataUrl } from "@/lib/contracts/content-loader";

export function renderB2bAgreementDocument(templateId: string, params: B2bParams): string {
  const template = getB2bTemplate(templateId);
  const resolved = resolveB2bParams(templateId, params as Record<string, unknown>);
  const interpolated = previewB2bBody(templateId, resolved);
  const articles = markdownSectionsToHtml(interpolated);
  const dateLabel = resolved.contractDate;
  const theme = loadContractTheme();
  const ref =
    resolved.contractDate.replace(/-/g, "") + "-B2B-" + String(templateId).slice(0, 8).toUpperCase();
  const logoData = readContractAssetDataUrl("scorp-logo.svg", "image/svg+xml");
  const brandMark = logoData
    ? `<img class="hud-logo" src="${logoData}" alt="" aria-hidden="true" />`
    : `<span class="hud-wordmark">${escapeHtml(theme.brand.cabinetName)}</span>`;

  const hud = `<div class="hud-band">
  <div class="hud-brand">
    ${brandMark}
    <small>${escapeHtml(theme.brand.legalName)}</small>
  </div>
  <dl class="hud-readout">
    <dt>DOC</dt><dd>B2B</dd><br/>
    <dt>REF</dt><dd>${escapeHtml(ref)}</dd><br/>
    <dt>TPL</dt><dd>${escapeHtml(templateId)}</dd>
  </dl>
</div>`;

  const css = buildThemeCss(theme, true, false);

  const sigBlock = `<section class="signatures">
  <p><strong>${escapeHtml(resolved.partyALegalName)}</strong><br/>${escapeHtml(resolved.partyARepresentativeName)} · ${escapeHtml(resolved.partyARepresentativeTitle)}</p>
  <p><strong>${escapeHtml(resolved.partyBLegalName)}</strong><br/>${escapeHtml(resolved.partyBRepresentativeName)} · ${escapeHtml(resolved.partyBRepresentativeTitle)}</p>
</section>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(template.documentTitle)} · ${escapeHtml(String(resolved.partyALegalName))}</title>
  <meta name="robots" content="noindex"/>
  <meta name="scorp-raster-profile" content="full"/>
  <style>${css}</style>
</head>
<body>
<div class="doc">
${hud}
<h1 class="doc-title">${escapeHtml(template.documentTitle)}</h1>
<p class="lead">Los Santos, ${escapeHtml(dateLabel)} · San Andreas</p>
<main>${articles}</main>
${sigBlock}
</div>
</body>
</html>`;
}