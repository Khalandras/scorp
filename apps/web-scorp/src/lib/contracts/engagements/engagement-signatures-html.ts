import { brand } from "@/content/brand";
import {
  cssFontFamily,
  escapeHtml,
  renderTypographicSignature,
} from "@/lib/contracts/contract-signature-html";
import { readContractAssetDataUrl } from "@/lib/contracts/content-loader";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";

export function renderEngagementSignaturesBlock(params: EngagementParams): string {
  const scriptFont = cssFontFamily("Caveat");
  const clientSig = renderTypographicSignature(String(params.clientRepresentativeName), scriptFont);
  const cabinetOverride =
    typeof params.cabinetSignatureHtml === "string" && params.cabinetSignatureHtml.trim()
      ? params.cabinetSignatureHtml
      : null;
  const cabinetSig = cabinetOverride
    ? `<div class="signature-script-wrap">${cabinetOverride}</div>`
    : `<div class="signature-script-wrap">${renderTypographicSignature(String(params.cabinetRepresentativeName), scriptFont)}</div>`;
  const seal = readContractAssetDataUrl("tampon-scorp.png", "image/png");

  return `<div class="signature-block">
  <div class="signature-grid">
    <div class="signature-cell">
      <div class="signature-label">${escapeHtml(String(params.clientLegalName))}</div>
      <div class="signature-role">${escapeHtml(String(params.clientRepresentativeTitle))}</div>
      <div class="signature-script-wrap">${clientSig}</div>
      <div class="signature-line"></div>
    </div>
    <div class="signature-cell">
      <div class="signature-label">${escapeHtml(brand.shortName)}</div>
      <div class="signature-role">${escapeHtml(String(params.cabinetRepresentativeTitle))}</div>
      ${cabinetSig}
      <div class="signature-caption">${escapeHtml(String(params.cabinetRepresentativeName))}</div>
      <div class="signature-line"></div>
    </div>
  </div>
  ${seal ? `<div class="seal-wrap"><img src="${seal}" alt="" class="seal" /></div>` : ""}
</div>`;
}