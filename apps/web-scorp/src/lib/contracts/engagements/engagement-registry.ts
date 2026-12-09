import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { engagementsContentRoot } from "@/lib/contracts/engagements/engagement-paths";
import {
  engagementParamsInputSchema,
  mergeEngagementParams,
  type EngagementParams,
  type EngagementParamsInput,
} from "@/lib/contracts/engagements/engagement-params-base";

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
  formHint: z.string().optional(),
  documentTitle: z.string(),
  category: z.string(),
  pole: z.enum(["penal", "inquiry", "conseil"]),
  audience: z.enum(["assistant", "manager"]),
  serviceIds: z.array(z.string()),
  markdownFile: z.string(),
  moduleKeys: z.array(z.string()),
  fieldGroups: z.array(fieldGroupSchema),
  defaultParams: z.record(z.string(), z.unknown()),
  sortOrder: z.number().optional(),
  hiddenFromCreation: z.boolean().optional(),
});

const packSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  templateId: z.string(),
  suggestedSectorIds: z.array(z.string()).optional(),
  defaultParams: z.record(z.string(), z.unknown()).optional(),
  modules: z.record(z.string(), z.boolean()).optional(),
  hiddenFromCreation: z.boolean().optional(),
});

const catalogSchema = z.object({
  version: z.number(),
  requiresOrganization: z.boolean().optional(),
  moduleDefs: z.record(z.string(), moduleDefSchema).default({}),
  services: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      pole: z.string(),
      amountHintUsd: z.array(z.number()).optional(),
    }),
  ),
  fieldDefs: z.record(z.string(), fieldDefSchema),
  templates: z.array(templateSchema),
  packs: z.array(packSchema).optional(),
});

export type EngagementPack = z.infer<typeof packSchema>;

export type EngagementFieldDef = z.infer<typeof fieldDefSchema> & { key: string };
export type EngagementFieldGroup = z.infer<typeof fieldGroupSchema>;
export type EngagementTemplate = z.infer<typeof templateSchema>;
export type EngagementCatalog = z.infer<typeof catalogSchema>;

let cachedCatalog: EngagementCatalog | null = null;

export function loadEngagementCatalog(): EngagementCatalog {
  if (cachedCatalog) return cachedCatalog;
  const root = engagementsContentRoot();
  const raw = fs.readFileSync(path.join(root, "catalog.json"), "utf8");
  cachedCatalog = catalogSchema.parse(JSON.parse(raw));
  return cachedCatalog;
}

function templateSortOrder(t: EngagementTemplate): number {
  return t.sortOrder ?? 100;
}

export function listTemplates(): EngagementTemplate[] {
  return [...loadEngagementCatalog().templates].sort(
    (a, b) => templateSortOrder(a) - templateSortOrder(b),
  );
}

export function listCreationTemplates(): EngagementTemplate[] {
  return listTemplates().filter((t) => !t.hiddenFromCreation);
}

export function listPacks(): EngagementPack[] {
  return loadEngagementCatalog().packs ?? [];
}

export function listCreationPacks(): EngagementPack[] {
  return listPacks().filter((p) => !p.hiddenFromCreation);
}

export function getPack(packId: string): EngagementPack {
  const p = listPacks().find((x) => x.id === packId);
  if (!p) throw new Error(`Pack engagement inconnu : ${packId}`);
  return p;
}

export function resolvePack(packId: string): {
  templateId: string;
  params: Record<string, unknown>;
} {
  const pack = getPack(packId);
  const template = getTemplate(pack.templateId);
  const baseModules =
    (template.defaultParams.modules as Record<string, boolean> | undefined) ?? {};
  const packModules = pack.modules ?? {};
  const mergedModules = { ...baseModules, ...packModules };
  const params: Record<string, unknown> = {
    ...template.defaultParams,
    ...(pack.defaultParams ?? {}),
    modules: mergedModules,
  };
  return { templateId: pack.templateId, params };
}

export function suggestPackForSector(sectorId: string | null | undefined): EngagementPack | null {
  if (!sectorId) return null;
  const packs = listCreationPacks();
  const match = packs.find((p) => p.suggestedSectorIds?.includes(sectorId));
  if (match) return match;
  return packs.find((p) => p.id === "pack_ent_portail") ?? packs[0] ?? null;
}

export function getTemplate(templateId: string): EngagementTemplate {
  const t = listTemplates().find((x) => x.id === templateId);
  if (!t) throw new Error(`Template engagement inconnu : ${templateId}`);
  return t;
}

export function getFieldDef(key: string): EngagementFieldDef | undefined {
  const defs = loadEngagementCatalog().fieldDefs;
  const d = defs[key];
  if (!d) return undefined;
  return { key, ...d };
}

export function resolveEngagementParams(
  templateId: string,
  input?: EngagementParamsInput | Record<string, unknown> | null,
): EngagementParams {
  const template = getTemplate(templateId);
  const parsed = engagementParamsInputSchema.safeParse(input ?? {});
  const safeInput = parsed.success ? parsed.data : {};
  const merged = mergeEngagementParams(
    template.defaultParams as Record<string, unknown>,
    safeInput,
  );
  return { ...merged, templateId };
}

export function readEngagementMarkdown(templateId: string): string {
  const template = getTemplate(templateId);
  const root = engagementsContentRoot();
  const file = path.join(root, template.markdownFile);
  if (!fs.existsSync(file)) throw new Error(`Markdown engagement introuvable : ${template.markdownFile}`);
  return fs.readFileSync(file, "utf8");
}

export function catalogForApi(): {
  services: EngagementCatalog["services"];
  fieldDefs: EngagementCatalog["fieldDefs"];
  moduleDefs: EngagementCatalog["moduleDefs"];
  packs: EngagementPack[];
  templates: Array<
    Pick<
      EngagementTemplate,
      | "id"
      | "title"
      | "formHint"
      | "documentTitle"
      | "category"
      | "pole"
      | "audience"
      | "moduleKeys"
      | "fieldGroups"
    >
  >;
} {
  const catalog = loadEngagementCatalog();
  const mapTemplate = (t: EngagementTemplate) => ({
    id: t.id,
    title: t.title,
    formHint: t.formHint,
    documentTitle: t.documentTitle,
    category: t.category,
    pole: t.pole,
    audience: t.audience,
    moduleKeys: t.moduleKeys,
    fieldGroups: t.fieldGroups,
  });
  return {
    services: catalog.services,
    fieldDefs: catalog.fieldDefs,
    moduleDefs: catalog.moduleDefs,
    packs: listCreationPacks(),
    templates: listCreationTemplates().map(mapTemplate),
  };
}