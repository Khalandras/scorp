import fs from "node:fs";
import path from "node:path";
import { contractsContentRoot } from "@/lib/contracts/paths";
import {
  listClauses,
  loadContractTheme,
  loadGrille,
  loadRenderPreset,
  loadSectorPack,
  readBlock,
  readContractAsset,
  readContractAssetDataUrl,
  readSheetBlock,
  type RenderPreset,
} from "@/lib/contracts/content-loader";
import { remunerationBlockId } from "@/lib/contracts/compensation-policies";
import { buildRenderVars, normalizeContractPay, resolveCompensationModel } from "@/lib/contracts/enrich-payload";
import { evaluateWhen, interpolateTemplate } from "@/lib/contracts/interpolate";
import type { ContractDocStatus, ContractPayload } from "@/lib/contracts/types";
import { mergedThemeWithOverride, type OrgThemeOverride } from "@/lib/contracts/contract-theme";
import { lookupSector, lookupSectorGrade } from "@/lib/contracts/grille";
import { applyArticleNumbers } from "@/lib/contracts/article-numbers";
import {
  buildFontFaceCss,
  cssFontFamily,
  escapeHtml,
  renderTypographicSignature,
  signatureFontMetaTags,
} from "@/lib/contracts/contract-signature-html";
import { signatureFontsFromPayload } from "@/lib/contracts/signature-fonts";

export type RenderDocumentInput = {
  payload: ContractPayload;
  presetId: string;
  docStatus: ContractDocStatus;
  contractId?: string;
  employerKind?: "PRESET" | "ORGANIZATION";
  themeOverride?: OrgThemeOverride;
  employerLogoUrl?: string;
  employerSignatureDataUrl?: string;
};


function mdParagraphs(text: string): string {
  return text
    .split(/\n\n+/)
    .map((p) => `<p>${escapeHtml(p).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>`)
    .join("\n");
}

function buildMarkdownSections(
  normalized: ContractPayload,
  vars: Record<string, unknown>,
  preset: RenderPreset,
): string[] {
  const sectorRow = lookupSectorGrade(normalized.sector.sectorId, normalized.contract.grade);
  const sector = sectorRow?.sector ?? lookupSector(normalized.sector.sectorId);
  if (!sector) throw new Error("Secteur inconnu");

  if (preset.layout === "sheet" && preset.sheetBlockIds?.length) {
    return preset.sheetBlockIds.map((id) => {
      const raw = readSheetBlock(id);
      return interpolateTemplate(raw, vars);
    });
  }

  const pack = loadSectorPack(normalized.sector.packId);
  const payBlock = remunerationBlockId(resolveCompensationModel(normalized));
  const missionsBlockId = sector.missionsBlockId ?? pack.missionsBlockId;
  const blockIds = [
    "parties",
    "definitions",
    missionsBlockId,
    pack.obligationsEmployerBlockId,
    pack.obligationsEmployeeBlockId,
    payBlock,
  ];
  if (normalized.pay.trialEnabled) blockIds.push("trial");
  blockIds.push("confidentiality", "employer_protection", "discipline", "termination");

  const sections: string[] = [];
  for (const id of blockIds) {
    const raw = readBlock(id);
    sections.push(interpolateTemplate(raw, vars));
  }
  const includeClauses =
    preset.layout === "sheet"
      ? preset.includeClausesInSheet === true
      : preset.includeAllClauses !== false;
  if (includeClauses) {
    for (const clause of listClauses()) {
      if ((normalized.clauses ?? []).includes(clause.id)) {
        if (!evaluateWhen(clause.when, normalized as unknown as Record<string, unknown>)) continue;
        sections.push(interpolateTemplate(clause.body, vars));
      }
    }
  }
  for (const id of ["signatures"]) {
    const raw = readBlock(id);
    sections.push(interpolateTemplate(raw, vars));
  }
  const rawCert = readBlock("certification");
  sections.push(interpolateTemplate(rawCert, vars));

  if (preset.layout !== "sheet") {
    return applyArticleNumbers(sections, "full");
  }
  return sections;
}

function extractTocEntries(sections: string[]): { num: string; title: string }[] {
  const entries: { num: string; title: string }[] = [];
  for (const chunk of sections) {
    const m = chunk.match(/^##\s+(\d+)\.\s+(.+)$/m);
    if (m) entries.push({ num: m[1], title: m[2].trim() });
  }
  return entries;
}

function renderSignatureGrid(employerSigHtml: string, employeeSigHtml: string): string {
  return `<div class="signature-grid">
  <div class="signature-cell"><div class="signature-label">Employeur</div>${employerSigHtml}<div class="signature-line"></div></div>
  <div class="signature-cell"><div class="signature-label">Salarié</div>${employeeSigHtml}<div class="signature-line"></div></div>
</div>`;
}

function resolveEmployerSignatureHtml(
  input: RenderDocumentInput,
  representativeName: string,
  cabinetSignatureDataUrl: string,
  scriptFont: string,
): string {
  if (input.docStatus !== "FINAL") return "";
  if (input.employerSignatureDataUrl) {
    return `<div class="cabinet-signature"><img src="${input.employerSignatureDataUrl}" alt="${escapeHtml(representativeName)}" /></div>`;
  }
  return `<div class="signature-script-wrap">${renderTypographicSignature(representativeName, scriptFont, {
    contractId: input.contractId,
    role: "employer",
  })}</div>`;
}

function resolveEmployeeSignatureHtml(
  input: RenderDocumentInput,
  fullName: string,
  scriptFont: string,
): string {
  if (input.docStatus !== "FINAL") return "";
  return `<div class="signature-script-wrap">${renderTypographicSignature(fullName, scriptFont, {
    contractId: input.contractId,
    role: "employee",
  })}</div>`;
}

export function buildThemeCss(
  theme: ReturnType<typeof loadContractTheme>,
  showHud: boolean,
  showFicheHero: boolean,
  themeOpts?: {
    signatureFamilies?: string[];
    sheetLayout?: boolean;
    employeeFiche?: boolean;
    engagementBody?: boolean;
    /** Aperçu iframe : pas de marges négatives HUD, largeur fluide */
    embedPreview?: boolean;
  },
): string {
  const c = theme.colors;
  const f = theme.fonts;
  const grid = c.hudGrid ?? "rgba(201, 162, 39, 0.06)";
  const sealSize = theme.seal.sizePx ?? 140;
  const sealFooterSize = theme.seal.footerSizePx ?? 52;
  const sealFooterOpacity = theme.seal.footerOpacity ?? 0.42;
  const sealRot = theme.seal.rotationDeg ?? -8;
  const sigHud = theme.seal.signatureHudMaxHeightPx ?? 44;
  const sigBlock = theme.seal.signatureBlockMaxHeightPx ?? 130;
  const serif = f.serif ?? f.display;
  const blockBorder = `color-mix(in srgb, ${c.ink} 12%, transparent)`;
  const sheetLayout = themeOpts?.sheetLayout === true;
  const employeeFiche = themeOpts?.employeeFiche === true;
  const pageMargin = employeeFiche ? "0 0 8mm 0" : "12mm";
  const engagementBody = themeOpts?.engagementBody === true;
  const embedPreview = themeOpts?.embedPreview === true;
  const bodyFont = engagementBody ? serif : f.sans;
  return `
  ${buildFontFaceCss({ signatureFamilies: themeOpts?.signatureFamilies })}
  @page { margin: ${pageMargin}; size: A4; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: ${bodyFont};
    font-size: 10.5pt;
    font-variant-numeric: lining-nums tabular-nums;
    color: ${c.ink};
    line-height: 1.52;
    background: ${c.paper};
  }
  .doc {
    max-width: 210mm;
    margin: 0 auto;
    padding: 12mm 14mm 16mm;
    position: relative;
    background: ${c.paper};
  }
  .hud-band {
    display: ${showHud ? "flex" : "none"};
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    background-color: ${c.hudBand};
    background-image:
      linear-gradient(${grid} 1px, transparent 1px),
      linear-gradient(90deg, ${grid} 1px, transparent 1px),
      linear-gradient(180deg, color-mix(in srgb, ${c.gold} 4%, transparent), transparent 40%);
    background-size: 12px 12px, 12px 12px, 100% 100%;
    color: ${c.hudBandText};
    padding: 12px 14px;
    margin: -12mm -14mm 16px;
    font-family: ${f.mono};
    font-size: 8pt;
    border-bottom: 1px solid color-mix(in srgb, ${c.gold} 35%, transparent);
    box-shadow: 0 4px 14px rgb(0 0 0 / 0.12);
  }
  .fiche-hero {
    display: ${showFicheHero ? "flex" : "none"};
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: ${employeeFiche ? "14px 10mm" : "10px 14px"};
    margin: ${employeeFiche ? "0 0 14px" : "-12mm -14mm 14px"};
    width: ${employeeFiche ? "100%" : "auto"};
    box-sizing: border-box;
    background: ${c.hudBand};
    border-bottom: 1px solid color-mix(in srgb, ${c.gold} 22%, transparent);
    box-shadow: ${employeeFiche ? "none" : "0 4px 14px rgb(0 0 0 / 0.12)"};
  }
  .fiche-hero .fiche-hero-brand { font-family: ${serif}; color: ${c.gold}; font-size: 12pt; letter-spacing: 0.06em; font-weight: 600; }
  .fiche-hero .fiche-hero-meta {
    font-family: ${f.mono};
    font-size: 7pt;
    color: ${c.hudBandText};
    text-align: right;
    line-height: 1.5;
  }
  .fiche-hero-payline {
    font-family: ${f.sans};
    font-size: 9pt;
    color: ${c.gold};
    margin-top: 6px;
    font-weight: 600;
  }
  .hud-brand { font-family: ${f.display}; color: ${c.gold}; font-size: 13pt; letter-spacing: 0.08em; font-weight: 600; }
  .hud-brand small {
    display: block;
    font-family: ${f.sans};
    font-size: 7pt;
    color: ${c.hudBandText};
    opacity: 0.88;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .hud-readout { text-align: right; font-family: ${f.mono}; font-size: 7.2pt; line-height: 1.55; }
  .hud-readout dt { color: ${c.hudAccent}; text-transform: uppercase; display: inline; font-weight: 500; }
  .hud-readout dd { display: inline; margin: 0 0 0 4px; color: ${c.hudBandText}; }
  .doc-title {
    font-family: ${serif};
    font-size: 17pt;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${c.ink};
    margin: 0 0 14px;
    border-bottom: 1px solid color-mix(in srgb, ${c.gold} 35%, transparent);
    padding-bottom: 10px;
  }
  .block {
    margin-bottom: 14px;
    padding: 11px 13px;
    border: 1px solid ${blockBorder};
    border-left: 3px solid color-mix(in srgb, ${c.gold} 55%, transparent);
    background: ${c.paper};
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.06);
    break-inside: avoid;
  }
  .block--pay {
    background: ${c.payPanelBg};
    border-color: color-mix(in srgb, ${c.gold} 28%, transparent);
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.06);
  }
  h2 {
    font-size: 11pt;
    margin: 0 0 8px;
    font-family: ${serif};
    font-weight: 600;
    letter-spacing: 0.04em;
    color: ${c.ink};
    border-bottom: 1px solid color-mix(in srgb, ${c.gold} 22%, transparent);
    padding-bottom: 4px;
  }
  p { margin: 0 0 8px; text-align: justify; }
  .article { margin-bottom: 14px; break-inside: avoid-page; }
  table.pay-schedule {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 12px;
    font-size: 9.5pt;
    font-variant-numeric: lining-nums tabular-nums;
  }
  table.pay-schedule th,
  table.pay-schedule td {
    border: 1px solid color-mix(in srgb, ${c.ink} 18%, transparent);
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }
  table.pay-schedule th {
    font-family: ${f.mono};
    font-size: 7.5pt;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: ${c.inkMuted};
    background: color-mix(in srgb, ${c.gold} 8%, ${c.paper});
  }
  strong { font-weight: 600; }
  footer, .footer-with-seal {
    margin-top: 22px;
    font-size: 7.5pt;
    color: ${c.inkMuted};
    font-family: ${f.mono};
    border-top: 1px solid color-mix(in srgb, ${c.gold} 25%, transparent);
    padding-top: 10px;
    line-height: 1.45;
  }
  .footer-with-seal {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    break-inside: avoid;
  }
  .footer-with-seal .footer-text { flex: 1; min-width: 0; }
  .seal-footer {
    width: ${sealFooterSize}px;
    height: auto;
    flex-shrink: 0;
    opacity: ${sealFooterOpacity};
    transform: rotate(${sealRot}deg);
    filter: drop-shadow(0 2px 4px rgb(0 0 0 / 0.15));
  }
  .seal-wrap {
    margin-top: 18px;
    text-align: right;
    break-inside: avoid;
  }
  .seal {
    display: inline-block;
    width: ${theme.seal.sizePx}px;
    height: ${theme.seal.sizePx}px;
    transform: rotate(${theme.seal.rotationDeg}deg);
    opacity: 0.94;
  }
  .watermark-draft {
    text-align: center;
    font-size: 1.4rem;
    font-family: ${f.mono};
    font-weight: 500;
    color: ${c.inkMuted};
    letter-spacing: 0.28em;
    padding: 14px 0 20px;
    transform: rotate(-6deg);
    user-select: none;
    pointer-events: none;
    text-transform: uppercase;
    border: 1px dashed color-mix(in srgb, ${c.inkMuted} 45%, transparent);
    margin-bottom: 8px;
  }
  .logo-inline svg { height: 28px; width: auto; }
  .doc-toc { margin: 0 0 1.2em; padding: 0.75em 1em; border: 1px solid ${blockBorder}; background: color-mix(in srgb, ${c.payPanelBg} 80%, ${c.paper}); break-inside: avoid; }
  .doc-toc h2, .doc-toc__title {
    font-size: 1rem;
    margin: 0 0 0.5em;
    font-family: ${serif};
    font-weight: 600;
    letter-spacing: 0.04em;
    color: ${c.ink};
  }
  .doc-toc ol { margin: 0; padding-left: 0; list-style: none; font-size: 0.92em; line-height: 1.45; }
  .doc-toc li { margin: 0.25em 0; }
  .doc-toc a { color: color-mix(in srgb, ${c.gold} 65%, ${c.ink}); text-decoration: none; border-bottom: 1px solid color-mix(in srgb, ${c.gold} 35%, transparent); }
  .doc-toc a:hover { border-bottom-color: color-mix(in srgb, ${c.gold} 55%, transparent); }
  ul.engagement-list {
    margin: 0 0 10px 1.1em;
    padding: 0;
    list-style: disc;
  }
  ul.engagement-list li { margin: 0.35em 0; text-align: left; }
  ul.line-items-block {
    margin: 10px 0 14px;
    padding: 10px 12px;
    list-style: none;
    border: 1px solid color-mix(in srgb, ${c.gold} 28%, transparent);
    background: ${c.payPanelBg};
    border-radius: 2px;
  }
  ul.line-items-block li {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    padding: 6px 0;
    border-bottom: 1px solid color-mix(in srgb, ${c.ink} 8%, transparent);
    text-align: left;
  }
  ul.line-items-block li:last-child { border-bottom: none; }
  .line-items-block__label { flex: 1; min-width: 0; }
  .line-items-block__amount {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    white-space: nowrap;
  }
  .seal-inline { margin-top: 1em; text-align: center; break-inside: avoid; }
  .seal-inline .seal-img {
    width: ${sealSize}px;
    height: auto;
    transform: rotate(${sealRot}deg);
    filter: drop-shadow(0 2px 6px rgb(0 0 0 / 0.18));
  }
  ::-webkit-scrollbar { width: 10px; height: 10px; }
  ::-webkit-scrollbar-track { background: ${c.paper}; }
  ::-webkit-scrollbar-thumb {
    background: color-mix(in srgb, ${c.gold} 35%, ${c.hudBand});
    border-radius: 6px;
    border: 2px solid ${c.paper};
  }
  .hud-band .cabinet-signature img {
    max-height: ${sigHud}px;
    width: auto;
    display: block;
    object-fit: contain;
    filter: brightness(1.05) contrast(1.02);
  }
  .block--signatures .cabinet-signature img {
    max-height: ${sigBlock}px;
    max-width: 100%;
    width: auto;
    display: block;
    object-fit: contain;
    margin: 6px 0 2px;
  }
  .block--signatures p { margin-bottom: 1.2em; }
  .signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-top: 1.5em;
    padding-top: 1em;
    border-top: 1px solid color-mix(in srgb, ${c.ink} 20%, transparent);
  }
  .signature-cell { min-height: 140px; }
  .signature-label { font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.08em; color: ${c.inkMuted}; margin-bottom: 4px; }
  .block--signatures .signature-line { border-bottom: 1px solid ${c.ink}; margin-top: 18px; }
  .signature-line { border-bottom: 1px solid ${c.ink}; margin-top: 48px; }
  .employer-logo img { max-height: 40px; width: auto; display: block; }
  .signature-script-wrap { min-height: 2.8em; margin: 6px 0 2px; }
  .signature-script {
    font-size: 2rem;
    line-height: 1.05;
    color: ${c.ink};
    display: inline-block;
  }
  @media print {
    .signature-script { transform: none !important; }
  }
  ${
    sheetLayout
      ? `
  .doc--sheet .block {
    box-shadow: none;
    margin-bottom: 8px;
    padding: 8px 10px;
    border: 1px solid ${blockBorder};
    border-left-width: 2px;
    border-left-color: color-mix(in srgb, ${c.gold} 40%, transparent);
  }
  .doc--sheet .block--pay {
    border-color: color-mix(in srgb, ${c.gold} 28%, transparent);
  }
  .doc--sheet .doc-title {
    font-size: 14pt;
    margin-bottom: 10px;
    padding-bottom: 6px;
  }
  .doc--sheet .signature-script {
    font-size: 1.65rem;
  }
  .doc--sheet .signature-cell {
    min-height: 110px;
  }
  ${
    employeeFiche
      ? `
  html, body {
    width: 100%;
    margin: 0;
    padding: 0;
  }
  .doc.doc--sheet {
    max-width: none;
    width: 100%;
    margin: 0;
    padding: 0 0 10mm;
  }
  .doc--sheet .fiche-hero {
    display: ${showFicheHero ? "flex" : "none"};
    align-items: flex-start;
    width: 100%;
    margin: 0 0 16px;
    padding: 14px 10mm;
    box-sizing: border-box;
    box-shadow: none;
  }
  .doc--sheet .fiche-hero .employer-logo img {
    max-height: 36px;
  }
  .doc--sheet .doc-title,
  .doc--sheet main,
  .doc--sheet footer,
  .doc--sheet .footer-with-seal {
    padding-left: 10mm;
    padding-right: 10mm;
  }
  .doc--sheet .doc-title {
    margin-top: 0;
    margin-bottom: 14px;
  }`
      : `
  .doc.doc--sheet {
    padding: 8mm 10mm 10mm;
  }`
  }
  @media print {
    .doc--sheet .block { break-inside: auto; margin-bottom: 8px; }
    .doc--sheet .seal-inline,
    .doc--sheet .fiche-hero { break-inside: avoid; }
    .doc--sheet .fiche-hero { width: 100%; margin-left: 0; margin-right: 0; }
  }`
      : ""
  }
  ${
    embedPreview
      ? `
  html { overflow-x: hidden; }
  body {
    font-size: 12pt;
    line-height: 1.66;
  }
  p { text-align: left; margin-bottom: 10px; }
  .article { margin-bottom: 1.4rem; scroll-margin-top: 12px; }
  .doc {
    max-width: min(100%, 52rem);
    width: 100%;
    margin: 0 auto;
    padding: 18px 20px 28px;
    position: relative;
    overflow: hidden;
  }
  .doc-title {
    font-size: 15pt;
    letter-spacing: 0.05em;
  }
  h2 { font-size: 12pt; }
  .lead { font-size: 10.5pt; }
  .hud-band {
    margin: 0 0 16px !important;
    width: 100%;
    box-sizing: border-box;
  }
  .watermark-draft--embed {
    position: absolute;
    z-index: 0;
    top: 42%;
    left: 50%;
    width: max-content;
    max-width: 95%;
    transform: translate(-50%, -50%) rotate(-20deg);
    margin: 0;
    padding: 0;
    border: none;
    font-size: clamp(1.75rem, 11vw, 3.5rem);
    letter-spacing: 0.22em;
    color: color-mix(in srgb, ${c.ink} 9%, transparent);
    opacity: 1;
    pointer-events: none;
    user-select: none;
    white-space: nowrap;
  }
  .doc > :not(.watermark-draft--embed) {
    position: relative;
    z-index: 1;
  }
  @media print {
    body { font-size: 10.5pt; line-height: 1.52; }
    p { text-align: justify; }
    .watermark-draft--embed {
      font-size: 1.4rem;
      transform: rotate(-6deg);
      position: static;
      border: 1px dashed color-mix(in srgb, ${c.inkMuted} 45%, transparent);
      padding: 14px 0 20px;
      margin-bottom: 8px;
      color: ${c.inkMuted};
    }
  }`
      : ""
  }
`;
}

export function renderContractDocument(input: RenderDocumentInput): string {
  const normalized = normalizeContractPay(input.payload);
  const preset = loadRenderPreset(input.presetId);
  const theme = mergedThemeWithOverride(loadContractTheme(), input.themeOverride);
  const isEmployeeFiche = preset.id === "employee-fiche";
  const isSheetLayout = preset.id === "employee-fiche" || preset.id === "sheet-a4";
  const hideHud = input.themeOverride?.hideCabinetHud === true;
  const showHud = preset.showHudBand && !isEmployeeFiche && !hideHud;
  const showFicheHero = isEmployeeFiche && !hideHud;
  const sectorRow = lookupSectorGrade(normalized.sector.sectorId, normalized.contract.grade);
  const sector = sectorRow?.sector ?? lookupSector(normalized.sector.sectorId);
  if (!sector) throw new Error("Secteur inconnu");

  const labelPackId = normalized.meta?.labelPackId ?? sector.labelPackId;
  const vars = buildRenderVars(normalized, sector, labelPackId, {
    contractId: input.contractId,
    docStatus: input.docStatus,
  });

  const sections = buildMarkdownSections(normalized, vars as Record<string, unknown>, preset);
  const grille = loadGrille();

  const sheetTitles: Record<string, string> = {
    sheet_header: "Certification",
    sheet_summary: "En bref",
    sheet_parties: "Parties",
    sheet_pay: "Rémunération",
    sheet_signatures: "Signatures",
  };

  const logoSvg = readContractAsset("scorp-logo.svg");
  const cabinetSignatureDataUrl = readContractAssetDataUrl(
    "cabinet-signature-zachary-sinclair.png",
    "image/png",
  );
  const showSeal = preset.showSeal && input.docStatus === "FINAL";
  const sealDataUrl = showSeal ? readContractAssetDataUrl("tampon-scorp.png", "image/png") : "";
  const sigFonts = signatureFontsFromPayload(normalized);
  const employerScript = cssFontFamily(sigFonts.employer || "Caveat");
  const employeeScript = cssFontFamily(sigFonts.employee || "Caveat");
  const employerSigFinal = resolveEmployerSignatureHtml(
    input,
    normalized.employer.representativeName ?? theme.brand.legalName,
    cabinetSignatureDataUrl,
    employerScript,
  );
  const employeeSigFinal = resolveEmployeeSignatureHtml(input, normalized.employee.fullName, employeeScript);

  const tocEntries = preset.layout !== "sheet" ? extractTocEntries(sections) : [];
  const tocHtml =
    tocEntries.length > 0
      ? `<nav class="doc-toc" aria-label="Sommaire"><h2>Sommaire</h2><ol>${tocEntries
          .map((e) => `<li><span class="toc-num">${escapeHtml(e.num)}.</span> ${escapeHtml(e.title)}</li>`)
          .join("")}</ol></nav>`
      : "";

  const bodyHtml = sections
    .map((chunk, i) => {
      const sheetId = preset.sheetBlockIds?.[i];
      const isPay = sheetId === "sheet_pay";
      const isSheetSignatures = sheetId === "sheet_signatures";
      if (chunk.startsWith("## ")) {
        const lines = chunk.split("\n");
        const h = lines[0].replace(/^##\s+/, "");
        const rest = lines.slice(1).join("\n");
        const isSignaturesSection = isSheetSignatures || /signatures/i.test(h);
        const isCert = h.toLowerCase().includes("certification") && showSeal && sealDataUrl;
        const sealOnFicheSigs =
          isEmployeeFiche && isSignaturesSection && showSeal && sealDataUrl;
        const sealInSection =
          isCert || sealOnFicheSigs
            ? `<div class="seal-inline" aria-hidden="true"><img class="seal-img" src="${sealDataUrl}" alt="" /></div>`
            : "";
        const sigClass = isSignaturesSection ? " block--signatures" : "";
        const sigGrid = isSignaturesSection
          ? renderSignatureGrid(employerSigFinal, employeeSigFinal)
          : "";
        return `<section class="block${isPay ? " block--pay" : ""}${sigClass}"><h2>${escapeHtml(h)}</h2>${mdParagraphs(rest)}${sigGrid}${sealInSection}</section>`;
      }
      const title = sheetId ? sheetTitles[sheetId] ?? sheetId : "";
      const sigClass = isSheetSignatures ? " block--signatures" : "";
      const sigGrid = isSheetSignatures
        ? renderSignatureGrid(employerSigFinal, employeeSigFinal)
        : "";
      const ficheSealSigs =
        isEmployeeFiche && isSheetSignatures && showSeal && sealDataUrl
          ? `<div class="seal-inline" aria-hidden="true"><img class="seal-img" src="${sealDataUrl}" alt="" /></div>`
          : "";
      return `<section class="block${isPay ? " block--pay" : ""}${sigClass}">${title ? `<h2>${escapeHtml(title)}</h2>` : ""}${mdParagraphs(chunk)}${sigGrid}${ficheSealSigs}</section>`;
    })
    .join("\n");

  const watermark =
    preset.watermarkIfDraft && input.docStatus === "DRAFT"
      ? `<div class="watermark-draft">${escapeHtml(theme.watermarkDraft)}</div>`
      : "";

  const ref = (vars.meta as { contractRef?: string }).contractRef ?? "";
  const statusLabel = (vars.meta as { docStatusLabel?: string }).docStatusLabel ?? "";

  const brandMark = input.employerLogoUrl
    ? `<span class="employer-logo"><img src="${input.employerLogoUrl}" alt="" /></span>`
    : input.employerKind === "ORGANIZATION"
      ? `<span class="logo-inline">${logoSvg}</span>`
      : `<span class="cabinet-signature"><img src="${cabinetSignatureDataUrl}" alt="${escapeHtml(theme.brand.legalName)}" /></span>`;
  const brandMarkCompact = input.employerLogoUrl
    ? brandMark
    : `<span class="logo-inline">${logoSvg}</span>`;
  const hud = showHud
    ? `<div class="hud-band">
  <div class="hud-brand">
    ${brandMark}
    <small>${escapeHtml(input.employerLogoUrl ? (normalized.employer.tradeName ?? theme.brand.legalName) : theme.brand.legalName)}</small>
  </div>
  <dl class="hud-readout">
    <dt>DOC</dt><dd>CDI</dd><br/>
    <dt>REF</dt><dd>${escapeHtml(ref)}</dd><br/>
    <dt>BRM</dt><dd>${escapeHtml(grille.version)}</dd><br/>
    <dt>STAT</dt><dd>${escapeHtml(statusLabel)}</dd>
  </dl>
</div>`
    : "";

  const ficheHeroBrand = input.employerLogoUrl
    ? brandMarkCompact
    : `<span class="logo-inline">${logoSvg}</span>`;
  const payVars = vars.pay as { weeklyAmountFormatted?: string };
  const jobLine = `${normalized.contract.jobTitle} · ${payVars.weeklyAmountFormatted ?? ""} / sem.`;
  const ficheHero = showFicheHero
    ? `<div class="fiche-hero">
  <div>
    <div class="fiche-hero-brand">${ficheHeroBrand}</div>
    <div class="fiche-hero-payline">${escapeHtml(jobLine)}</div>
  </div>
  <div class="fiche-hero-meta">
    <div>REF · ${escapeHtml(ref)}</div>
    <div>${escapeHtml(statusLabel)}</div>
  </div>
</div>`
    : "";

  const docHeading = isSheetLayout ? "Fiche d'embauche - CDI" : "Contrat de travail - CDI";
  const title = `${isSheetLayout ? "Fiche" : "Contrat"} · ${escapeHtml(normalized.employee.fullName)}`;
  const footerText = isSheetLayout
    ? `${escapeHtml(ref)} · ${escapeHtml(statusLabel)}`
    : `Document confidentiel · ${escapeHtml(theme.brand.legalName)} · Barreau de Los Santos · ${escapeHtml(ref)} · Barème ${escapeHtml(grille.version)}`;
  const footerHtml =
    showSeal && sealDataUrl && !isEmployeeFiche
      ? `<footer class="footer-with-seal"><span class="footer-text">${footerText}</span><img class="seal-footer" src="${sealDataUrl}" alt="" aria-hidden="true" /></footer>`
      : `<footer>${footerText}</footer>`;

  const rasterProfile = isEmployeeFiche ? "fiche" : "full";

  const signatureMeta =
    input.docStatus === "FINAL"
      ? signatureFontMetaTags(sigFonts, Boolean(input.employerSignatureDataUrl), escapeHtml)
      : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8"/>
<title>${title}</title>
<meta name="robots" content="noindex"/>
<meta name="scorp-raster-profile" content="${rasterProfile}"/>
${signatureMeta}
<style>${buildThemeCss(theme, showHud, showFicheHero, {
    signatureFamilies: [sigFonts.employer, sigFonts.employee],
    sheetLayout: isSheetLayout,
    employeeFiche: isEmployeeFiche,
  })}</style>
</head>
<body>
<div class="doc${isSheetLayout ? " doc--sheet" : ""}">
${watermark}
${hud}
${ficheHero}
<h1 class="doc-title">${escapeHtml(docHeading)}</h1>
${tocHtml}
<main>${bodyHtml}</main>
${footerHtml}
</div>
</body>
</html>`;
}

export function markdownFromSections(input: RenderDocumentInput): string {
  const normalized = normalizeContractPay(input.payload);
  const preset = loadRenderPreset(input.presetId);
  const sectorRow = lookupSectorGrade(normalized.sector.sectorId, normalized.contract.grade);
  const sector = sectorRow?.sector ?? lookupSector(normalized.sector.sectorId);
  if (!sector) throw new Error("Secteur inconnu");
  const labelPackId = normalized.meta?.labelPackId ?? sector.labelPackId;
  const vars = buildRenderVars(normalized, sector, labelPackId, {
    contractId: input.contractId,
    docStatus: input.docStatus,
  });
  return buildMarkdownSections(normalized, vars as Record<string, unknown>, preset).join("\n\n");
}