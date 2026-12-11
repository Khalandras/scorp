import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

export function mergeLegalActParams(
  templateKey: string,
  input?: Record<string, unknown> | null,
): ProcedureActParams {
  const template = getLegalActTemplate(templateKey);
  const base = { ...(template.defaultParams as ProcedureActParams) };
  const merged = { ...base, ...(input ?? {}) };
  if (!merged.modules || typeof merged.modules !== "object") {
    merged.modules = {};
  }
  return merged;
}

export function defaultParamsForTemplate(templateKey: string): ProcedureActParams {
  return mergeLegalActParams(templateKey, null);
}