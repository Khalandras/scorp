import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

/** Toujours repris du dossier rattaché. */
const MATTER_KEYS = new Set(["matterNumber", "matterTitle", "legalCorpusKey"]);

function isBlank(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return !value.trim();
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

/** Rattacher un dossier complète les champs vides sans effacer ce qui est déjà rédigé. */
export function applyMatterPrefill(
  current: ProcedureActParams,
  prefilled: ProcedureActParams,
): ProcedureActParams {
  const out: ProcedureActParams = { ...current };
  for (const [key, value] of Object.entries(prefilled)) {
    if (isBlank(value)) continue;
    if (MATTER_KEYS.has(key) || isBlank(current[key])) out[key] = value;
  }
  if (isBlank(current.clientDisplayName) && prefilled.senderMode) out.senderMode = prefilled.senderMode;
  return out;
}
