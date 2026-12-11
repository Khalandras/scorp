import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { legalActsContentRoot } from "@/lib/legal-acts/legal-act-paths";

const clientContributeSchema = z.object({
  enabled: z.boolean(),
  guidance: z.string(),
  editors: z.array(z.string()),
  editableParams: z.array(z.string()),
});

const fieldDefSchema = z.object({
  type: z.string(),
  label: z.string(),
  hint: z.string().optional(),
  options: z.array(z.string()).optional(),
  audience: z.enum(["client", "staff", "readonly"]).optional(),
});

const templateSchema = z.object({
  id: z.string(),
  title: z.string(),
  documentTitle: z.string(),
  summary: z.string(),
  guidanceTip: z.string(),
  articleBadges: z.array(z.string()),
  phase: z.enum([
    "client_faits",
    "urgence_parquet",
    "juge_audience",
    "voies_constitutionnelles",
    "civil_contentieux",
  ]),
  markdownFile: z.string(),
  fieldGroups: z.array(z.object({ label: z.string(), fields: z.array(z.string()) })),
  moduleKeys: z.array(z.string()),
  defaultParams: z.record(z.string(), z.unknown()),
  sortOrder: z.number().optional(),
  clientContribute: clientContributeSchema.optional(),
});

const catalogSchema = z.object({
  version: z.number(),
  phaseLabels: z.record(z.string(), z.string()).optional(),
  fieldDefs: z.record(z.string(), fieldDefSchema),
  moduleDefs: z.record(z.string(), z.object({ label: z.string(), hint: z.string().optional() })).optional(),
  templates: z.array(templateSchema),
});

export type LegalActTemplate = z.infer<typeof templateSchema>;
export type LegalActCatalog = z.infer<typeof catalogSchema>;
export type LegalActPhase = LegalActTemplate["phase"];

let cached: LegalActCatalog | null = null;

export function loadLegalActCatalog(): LegalActCatalog {
  if (cached) return cached;
  const root = legalActsContentRoot();
  cached = catalogSchema.parse(JSON.parse(fs.readFileSync(path.join(root, "catalog.json"), "utf8")));
  return cached;
}

export function listLegalActTemplates(): LegalActTemplate[] {
  return [...loadLegalActCatalog().templates].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export function listTemplatesByPhase(phase: LegalActPhase): LegalActTemplate[] {
  return listLegalActTemplates().filter((t) => t.phase === phase);
}

export function getLegalActTemplate(templateKey: string): LegalActTemplate {
  const t = listLegalActTemplates().find((x) => x.id === templateKey);
  if (!t) throw new Error(`legal_act_template_unknown: ${templateKey}`);
  return t;
}

export function readLegalActMarkdown(relativeFile: string): string {
  const root = legalActsContentRoot();
  const file = path.join(root, relativeFile);
  if (!fs.existsSync(file)) throw new Error(`legal_act_markdown_missing: ${relativeFile}`);
  return fs.readFileSync(file, "utf8");
}
