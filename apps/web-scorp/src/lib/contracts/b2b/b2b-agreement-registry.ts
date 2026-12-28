import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { b2bAgreementsContentRoot } from "@/lib/contracts/b2b/b2b-agreement-paths";
import {
  b2bParamsInputSchema,
  mergeB2bParams,
  resolveB2bDureeSemaines,
  type B2bParams,
} from "@/lib/contracts/b2b/b2b-params-base";
import { interpolateEngagementTemplate } from "@/lib/contracts/engagements/engagement-interpolate";

const fieldDefSchema = z.object({
  type: z.string(),
  label: z.string(),
  hint: z.string().optional(),
});

const moduleDefSchema = z.object({
  label: z.string(),
  hint: z.string(),
});

const fieldGroupSchema = z.object({
  label: z.string(),
  fields: z.array(z.string()),
});

const templateSchema = z.object({
  id: z.string(),
  title: z.string(),
  documentTitle: z.string(),
  markdownFile: z.string(),
  moduleKeys: z.array(z.string()),
  fieldGroups: z.array(fieldGroupSchema),
  defaultParams: z.record(z.string(), z.unknown()),
});

const catalogSchema = z.object({
  version: z.number(),
  moduleDefs: z.record(z.string(), moduleDefSchema).default({}),
  fieldDefs: z.record(z.string(), fieldDefSchema),
  templates: z.array(templateSchema),
});

export type B2bFieldGroup = z.infer<typeof fieldGroupSchema>;
export type B2bTemplate = z.infer<typeof templateSchema>;
export type B2bCatalog = z.infer<typeof catalogSchema>;

let cachedCatalog: B2bCatalog | null = null;

export function loadB2bCatalog(): B2bCatalog {
  if (cachedCatalog) return cachedCatalog;
  const root = b2bAgreementsContentRoot();
  const raw = fs.readFileSync(path.join(root, "catalog.json"), "utf8");
  cachedCatalog = catalogSchema.parse(JSON.parse(raw));
  return cachedCatalog;
}

export function getB2bTemplate(templateId: string): B2bTemplate {
  const t = loadB2bCatalog().templates.find((x) => x.id === templateId);
  if (!t) throw new Error(`Template B2B inconnu : ${templateId}`);
  return t;
}

export function readB2bMarkdown(templateId: string): string {
  const t = getB2bTemplate(templateId);
  const root = b2bAgreementsContentRoot();
  return fs.readFileSync(path.join(root, t.markdownFile), "utf8");
}

function buildB2bBankingCoordBlock(params: Record<string, unknown>): string {
  const a = String(params.partyAIbanFormatted ?? "").trim();
  const b = String(params.partyBIbanFormatted ?? "").trim();
  const lines: string[] = [];
  if (a) lines.push(`Partie A : **${a}**`);
  if (b) lines.push(`Partie B : **${b}**`);
  if (lines.length === 0) {
    return "Les IBAN professionnels des parties seront communiqués pour le règlement par virement.";
  }
  return `${lines.join(" · ")}. Les sommes dues sont réglées par virement sur l'IBAN de la partie créancière.`;
}

export function resolveB2bParams(templateId: string, raw: Record<string, unknown>): B2bParams {
  const template = getB2bTemplate(templateId);
  const merged = mergeB2bParams(template.defaultParams, raw);
  return b2bParamsInputSchema.parse(merged);
}

export function b2bTemplateVars(params: B2bParams): { vars: Record<string, string>; modules: Record<string, boolean> } {
  const contractDateFr = params.contractDate.split("-").reverse().join("/");
  const vars: Record<string, string> = {
    contractDate: contractDateFr,
    partyALegalName: String(params.partyALegalName),
    partyARepresentativeName: String(params.partyARepresentativeName),
    partyARepresentativeTitle: String(params.partyARepresentativeTitle),
    partyBLegalName: String(params.partyBLegalName),
    partyBRepresentativeName: String(params.partyBRepresentativeName),
    partyBRepresentativeTitle: String(params.partyBRepresentativeTitle),
    sectorLabel: String(params.sectorLabel),
    billingFrequencyLabel: String(params.billingFrequencyLabel),
    dureeSemaines: String(
      resolveB2bDureeSemaines(params as unknown as Record<string, unknown>),
    ),
    dureeMois: String((params as Record<string, unknown>).dureeMois ?? ""),
    remisePercent: String(params.remisePercent),
    remisePlafondUsd: String(params.remisePlafondUsd),
    packageTotal: String(params.packageTotal),
    lineItemsBlock:
      String(params.lineItemsBlock).trim() || "Prestations selon grille et offres convenues entre les parties.",
    partyAIbanFormatted: String(
      (params as Record<string, unknown>).partyAIbanFormatted ??
        "",
    ),
    partyBIbanFormatted: String(
      (params as Record<string, unknown>).partyBIbanFormatted ??
        "",
    ),
    bankingCoordBlock: buildB2bBankingCoordBlock(params as Record<string, unknown>),
  };
  const modules: Record<string, boolean> = {};
  const mod = params.modules as Record<string, boolean> | undefined;
  modules.remises = Boolean(mod?.remises) || Number(params.remisePercent) > 0;
  modules.inKind = Boolean(mod?.inKind);
  modules.customArticles = Boolean(mod?.customArticles);
  modules.discountsDetail = Boolean(mod?.discountsDetail);
  modules.cabinetVisaRequired = Boolean(mod?.cabinetVisaRequired);
  modules.cabinetVisaOptional = Boolean(mod?.cabinetVisaOptional);
  modules.cabinetVisaNone = Boolean(mod?.cabinetVisaNone);
  modules.coPresent = Boolean(mod?.coPresent);
  vars.inKindBlock = String((params as Record<string, unknown>).inKindBlock ?? "");
  vars.discountsBlock = String((params as Record<string, unknown>).discountsBlock ?? "");
  vars.customArticlesBlock = String((params as Record<string, unknown>).customArticlesBlock ?? "");
  vars.coPresentBlock = String((params as Record<string, unknown>).coPresentBlock ?? "");
  vars.cabinetVisaOptionalNote = String((params as Record<string, unknown>).cabinetVisaOptionalNote ?? "");
  return { vars, modules };
}

export function previewB2bBody(templateId: string, params: B2bParams): string {
  const md = readB2bMarkdown(templateId);
  const { vars, modules } = b2bTemplateVars(params);
  return interpolateEngagementTemplate(md, vars, modules);
}

export function loadSectorServicesDefaults(): Record<string, { grilleLineId: string; label: string }[]> {
  const root = b2bAgreementsContentRoot();
  const file = path.join(root, "sector-services.json");
  if (!fs.existsSync(file)) return {};
  const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as {
    defaultsBySector?: Record<string, { grilleLineId: string; label: string }[]>;
  };
  return parsed.defaultsBySector ?? {};
}