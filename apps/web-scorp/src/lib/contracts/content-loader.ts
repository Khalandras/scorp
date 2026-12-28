import fs from "node:fs";
import path from "node:path";
import { contractsContentRoot } from "@/lib/contracts/paths";

export type GrilleGrade = {
  gradeId: string;
  saGradeRef: string;
  labelFr: string;
  defaultJobTitle?: string;
  weeklyAmount: number;
  trialWeeklyAmount: number | null;
};

export type GrilleSector = {
  id: string;
  labelFr: string;
  packId: string;
  labelPackId: string;
  missionsBlockId?: string;
  grades: GrilleGrade[];
};

export type LegalCodeRefs = {
  codeTitle: string;
  shortTitle: string;
  version: string;
  effectiveDate: string;
  articles: Record<string, { chapter: number; articleId: string; labelFr: string }>;
};

let legalRefsCache: LegalCodeRefs | null = null;

export function loadLegalRefs(): LegalCodeRefs {
  if (legalRefsCache) return legalRefsCache;
  const root = contractsContentRoot();
  legalRefsCache = JSON.parse(
    fs.readFileSync(path.join(root, "code-irs-refs.json"), "utf8"),
  ) as LegalCodeRefs;
  return legalRefsCache;
}

/** @deprecated Utiliser loadLegalRefs */
export const loadCodeSaRefs = loadLegalRefs;

export function formatLegalCitation(key: string): string {
  const refs = loadLegalRefs();
  const row = refs.articles[key];
  if (!row) return refs.shortTitle;
  return `ch. ${row.chapter}, art. ${row.articleId} du ${refs.codeTitle}`;
}

/** @deprecated Utiliser formatLegalCitation */
export const formatCtsaCitation = formatLegalCitation;

export type GrilleFile = {
  version: string;
  effectiveDate: string;
  currency: string;
  paymentFrequency: string;
  sectors: GrilleSector[];
};

export type EmployerPreset = {
  id: string;
  legalName: string;
  tradeName: string;
  addressLines: string[];
  representativeTitle: string;
  defaultRepresentativeName: string;
  defaultSigningLawyerName: string;
  internalRulesVersion: string;
  defaultSectorId: string;
  labelPackId: string;
  ibanPro?: string;
};

export type SectorPack = {
  id: string;
  sectorId: string;
  missionsBlockId: string;
  obligationsEmployerBlockId: string;
  obligationsEmployeeBlockId: string;
};

export type ClauseMeta = {
  id: string;
  label: string;
  required: boolean;
  when?: string;
  body: string;
};

export type CompensationPoliciesFile = {
  defaultPolicyBySector: Record<string, string>;
  defaultBaseRatioOfMax: number;
  defaultParticipationClauseBySector?: Record<string, string>;
  defaultParticipationClause: string;
};

export type ContractTheme = {
  deliverablesEpoch?: string;
  brand: { cabinetName: string; legalName: string; sealText: string };
  colors: Record<string, string>;
  fonts: { display: string; serif: string; sans: string; mono: string; scriptSignature?: string };
  seal: {
    text: string;
    rotationDeg: number;
    sizePx: number;
    footerSizePx?: number;
    footerOpacity?: number;
    signatureBlockMaxHeightPx?: number;
    signatureHudMaxHeightPx?: number;
  };
  watermarkDraft: string;
};

export type RenderPreset = {
  id: string;
  labelFr: string;
  layout: "full" | "sheet";
  showSeal: boolean;
  showHudBand: boolean;
  watermarkIfDraft: boolean;
  blockIds?: string[] | null;
  sheetBlockIds?: string[];
  includeAllClauses?: boolean;
  includeClausesInSheet?: boolean;
};

let grilleCache: GrilleFile | null = null;
let compensationPoliciesCache: CompensationPoliciesFile | null = null;
let themeCache: ContractTheme | null = null;
const presetCache = new Map<string, RenderPreset>();

export function loadCompensationPoliciesFile(): CompensationPoliciesFile {
  if (compensationPoliciesCache) return compensationPoliciesCache;
  const root = contractsContentRoot();
  compensationPoliciesCache = JSON.parse(
    fs.readFileSync(path.join(root, "compensation-policies.json"), "utf8"),
  ) as CompensationPoliciesFile;
  return compensationPoliciesCache;
}

export function loadGrille(): GrilleFile {
  if (grilleCache) return grilleCache;
  const root = contractsContentRoot();
  grilleCache = JSON.parse(
    fs.readFileSync(path.join(root, "grille.json"), "utf8"),
  ) as GrilleFile;
  return grilleCache;
}

export function loadEmployerPreset(presetId: string): EmployerPreset {
  const root = contractsContentRoot();
  const file = path.join(root, "presets", `${presetId}-employer.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`Preset employeur inconnu: ${presetId}`);
  }
  return JSON.parse(fs.readFileSync(file, "utf8")) as EmployerPreset;
}

export function loadSectorPack(packId: string): SectorPack {
  const root = contractsContentRoot();
  const file = path.join(root, "packs", `${packId}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`Pack secteur inconnu: ${packId}`);
  }
  return JSON.parse(fs.readFileSync(file, "utf8")) as SectorPack;
}

export function readBlock(blockId: string): string {
  const root = contractsContentRoot();
  const file = path.join(root, "blocks", `${blockId}.md`);
  if (!fs.existsSync(file)) {
    throw new Error(`Bloc inconnu: ${blockId}`);
  }
  return fs.readFileSync(file, "utf8");
}

export function readSheetBlock(blockId: string): string {
  const root = contractsContentRoot();
  const file = path.join(root, "sheets", `${blockId}.md`);
  if (!fs.existsSync(file)) {
    throw new Error(`Feuille inconnue: ${blockId}`);
  }
  return fs.readFileSync(file, "utf8");
}

export function readContractAsset(fileName: string): string {
  const root = contractsContentRoot();
  const file = path.join(root, "assets", fileName);
  return fs.readFileSync(file, "utf8");
}

export function readContractAssetDataUrl(fileName: string, mimeType: string): string {
  const file = path.join(contractsContentRoot(), "assets", fileName);
  const b64 = fs.readFileSync(file).toString("base64");
  return `data:${mimeType};base64,${b64}`;
}

export function loadContractTheme(): ContractTheme {
  if (themeCache) return themeCache;
  const root = contractsContentRoot();
  themeCache = JSON.parse(fs.readFileSync(path.join(root, "theme.json"), "utf8")) as ContractTheme;
  return themeCache;
}

export function loadRenderPreset(presetId: string): RenderPreset {
  const cached = presetCache.get(presetId);
  if (cached) return cached;
  const root = contractsContentRoot();
  const file = path.join(root, "render-presets", `${presetId}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`Preset rendu inconnu: ${presetId}`);
  }
  const preset = JSON.parse(fs.readFileSync(file, "utf8")) as RenderPreset;
  presetCache.set(presetId, preset);
  return preset;
}

export function listClauses(): ClauseMeta[] {
  const root = contractsContentRoot();
  const dir = path.join(root, "clauses");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
  return files.map((name) => parseClauseFile(fs.readFileSync(path.join(dir, name), "utf8")));
}

function parseClauseFile(raw: string): ClauseMeta {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error("Clause sans front matter YAML");
  }
  const fm = match[1];
  const body = match[2].trim();
  const id = fm.match(/^id:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const label = fm.match(/^label:\s*(.+)$/m)?.[1]?.trim() ?? id;
  const required = fm.match(/^required:\s*(.+)$/m)?.[1]?.trim() === "true";
  const when = fm.match(/^when:\s*(.+)$/m)?.[1]?.trim();
  return { id, label, required, when, body };
}

export function loadLabelPack(labelPackId: string): Record<string, { labelFr: string; contractRoleLine: string }> {
  const root = contractsContentRoot();
  const file = path.join(root, "label-packs", `${labelPackId}.json`);
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as {
    grades: Record<string, { labelFr: string; contractRoleLine: string }>;
  };
  return data.grades;
}