import {
  sentenceExportBrandHeader,
  sentenceSheetClosingLine,
  sentenceSheetDefaultTitle,
} from "@/content/facade-sentence";
import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import { formatCustodyMinutes, formatFine } from "@/lib/legal/seven-sentence/format";
import type { SentenceComputeResult } from "@/lib/legal/seven-sentence/types";
import { TIER_LABELS } from "@/lib/legal/seven-sentence/types";

export type SentenceSheetRenderInput = {
  result: SentenceComputeResult;
  scenarioLabel?: string;
  matterNumber?: string | null;
  matterTitle?: string | null;
  sheetLabel?: string | null;
};

export function renderSentenceSheetHtml(input: SentenceSheetRenderInput): string {
  const { result } = input;
  const dateFr = new Date().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const matterLine =
    input.matterNumber || input.matterTitle
      ? `<div class="meta-row"><span class="meta-k">Dossier</span> ${escapeHtml([input.matterNumber, input.matterTitle].filter(Boolean).join(" · "))}</div>`
      : "";

  const rows = result.lines
    .map((l) => {
      const ag =
        l.aggravantLabels.length > 0
          ? `<div class="ag">${escapeHtml(l.aggravantLabels.join(" · "))}</div>`
          : "";
      return `<tr>
  <td class="art">${escapeHtml(l.article)}</td>
  <td class="lbl">${escapeHtml(l.label)}${ag}</td>
  <td class="tier">${escapeHtml(TIER_LABELS[l.selectedTier])}</td>
  <td class="num">${escapeHtml(formatFine(l.retainedFine))}</td>
  <td class="num">${escapeHtml(formatCustodyMinutes(l.retainedCustodyMinutes))}</td>
</tr>`;
    })
    .join("\n");

  const title = input.sheetLabel ?? sentenceSheetDefaultTitle;

  const scenarioBlock = input.scenarioLabel
    ? `<div class="scenario-band">${escapeHtml(input.scenarioLabel)}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8"/>
<title>${escapeHtml(title)}</title>
<meta name="robots" content="noindex"/>
<meta name="scorp-raster-profile" content="fiche"/>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: Georgia, "Times New Roman", "Cormorant Garamond", serif;
    font-size: 11pt;
    color: #2c2416;
    background: #ebe6dc;
  }
  .doc {
    max-width: 720px;
    margin: 0 auto;
    padding: 32px 36px 40px;
    background: #fffef9;
    border: 1px solid #c9b896;
    box-shadow: 0 1px 0 #e8e0d0;
  }
  .doc-header {
    border-bottom: 2px solid #c9b896;
    padding-bottom: 14px;
    margin-bottom: 18px;
  }
  .brand-lock {
    font-size: 11pt;
    letter-spacing: 0.28em;
    text-transform: uppercase;
    color: #8a7344;
    font-weight: 600;
  }
  .brand-rule {
    margin-top: 8px;
    height: 1px;
    background: linear-gradient(90deg, #c9b896, transparent 85%);
  }
  h1 {
    font-size: 17pt;
    font-weight: 600;
    margin: 0 0 10px;
    color: #2c2416;
    letter-spacing: 0.02em;
  }
  .meta-row {
    font-size: 9pt;
    color: #5c5348;
    margin-bottom: 5px;
    line-height: 1.45;
  }
  .meta-k {
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #8a7344;
    font-size: 8pt;
    margin-right: 6px;
  }
  .scenario-band {
    margin: 12px 0 16px;
    padding: 10px 14px;
    background: #f7f2e8;
    border-left: 3px solid #8a7344;
    font-size: 10pt;
    font-weight: 600;
    color: #3d3529;
    letter-spacing: 0.04em;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 8px;
    font-size: 10pt;
  }
  th {
    text-align: left;
    font-size: 7.5pt;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #6b6258;
    border-bottom: 2px solid #c9b896;
    padding: 8px 5px;
    background: #faf6ee;
  }
  td {
    vertical-align: top;
    padding: 9px 5px;
    border-bottom: 1px solid #e8e0d0;
  }
  .art { width: 12%; font-weight: 600; color: #3d3529; }
  .lbl { width: 36%; }
  .ag { font-size: 8pt; color: #6b6258; margin-top: 3px; font-style: italic; }
  .tier { width: 18%; font-family: ui-monospace, "JetBrains Mono", monospace; font-size: 8.5pt; color: #5c5348; }
  .num { width: 17%; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .total {
    margin-top: 22px;
    padding: 16px 18px;
    background: #f0e8d6;
    border: 1px solid #c9b896;
    font-size: 14pt;
    font-weight: 700;
    color: #2c2416;
    text-align: center;
    letter-spacing: 0.03em;
  }
  .total-label {
    display: block;
    font-size: 8pt;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: #8a7344;
    margin-bottom: 6px;
  }
  .disclaimer {
    margin-top: 18px;
    font-size: 8.5pt;
    color: #6b6258;
    line-height: 1.45;
    text-align: center;
    font-style: italic;
  }
  .closing {
    margin-top: 22px;
    padding-top: 12px;
    border-top: 1px solid #e0d6c4;
    font-size: 7.5pt;
    text-align: center;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #8a7344;
  }
</style>
</head>
<body>
<div class="doc">
  <header class="doc-header">
    <div class="brand-lock">${escapeHtml(sentenceExportBrandHeader)}</div>
    <div class="brand-rule"></div>
  </header>
  <h1>${escapeHtml(title)}</h1>
  ${matterLine}
  <div class="meta-row"><span class="meta-k">Établi le</span>${escapeHtml(dateFr)}</div>
  ${scenarioBlock}
  <table>
    <thead>
      <tr>
        <th>Art.</th>
        <th>Chef</th>
        <th>Palier retenu</th>
        <th style="text-align:right">Amende</th>
        <th style="text-align:right">Détention</th>
      </tr>
    </thead>
    <tbody>
      ${rows || `<tr><td colspan="5">Aucun chef</td></tr>`}
    </tbody>
  </table>
  <div class="total">
    <span class="total-label">Total retenu</span>
    ${escapeHtml(formatFine(result.retainedFine))} · ${escapeHtml(formatCustodyMinutes(result.retainedCustodyMinutes))}
  </div>
  <p class="disclaimer">${escapeHtml(result.disclaimer)}</p>
  <p class="closing">${escapeHtml(sentenceSheetClosingLine)}</p>
</div>
</body>
</html>`;
}