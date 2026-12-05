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
});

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

export function listTemplates(): EngagementTemplate[] {
  return loadEngagementCatalog().templates;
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
  return {
    services: catalog.services,
    fieldDefs: catalog.fieldDefs,
    moduleDefs: catalog.moduleDefs,
    templates: catalog.templates.map((t) => ({
      id: t.id,
      title: t.title,
      formHint: t.formHint,
      documentTitle: t.documentTitle,
      category: t.category,
      pole: t.pole,
      audience: t.audience,
      moduleKeys: t.moduleKeys,
      fieldGroups: t.fieldGroups,
    })),
  };
}