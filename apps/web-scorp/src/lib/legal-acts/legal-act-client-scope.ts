import { getLegalActTemplate, loadLegalActCatalog } from "@/lib/legal-acts/legal-act-registry";

const STAFF_ONLY_PARAMS = new Set([
  "modules",
  "legalCorpusKey",
  "recipientLabel",
  "attorneyName",
  "actDate",
  "matterNumber",
  "matterTitle",
]);

const EDITOR_PARAM_KEYS: Record<string, string[]> = {
  chrono: ["sequences", "witnesses", "attachmentKinds", "attachmentFree"],
  declaration: ["denials", "denyAllFacts", "recognizedFacts", "abuseFlags", "numberedRequests"],
  plainte: ["grievances"],
  pg: ["demands"],
  incident: ["incidentRubrics"],
  clientSignature: ["clientSignatoryName", "clientSignatureFont"],
};

export function isClientContributeEnabled(templateKey: string): boolean {
  const t = getLegalActTemplate(templateKey);
  return Boolean(t.clientContribute?.enabled);
}

export function getClientContributeGuidance(templateKey: string): string {
  const t = getLegalActTemplate(templateKey);
  return t.clientContribute?.guidance?.trim() ?? "";
}

export function getClientContributeEditors(templateKey: string): string[] {
  const t = getLegalActTemplate(templateKey);
  return t.clientContribute?.editors ?? [];
}

export function getClientEditableKeys(templateKey: string): string[] {
  const catalog = loadLegalActCatalog();
  const template = getLegalActTemplate(templateKey);
  const cc = template.clientContribute;
  if (!cc?.enabled) return [];

  const keys = new Set<string>(cc.editableParams ?? []);
  for (const group of template.fieldGroups) {
    for (const fieldKey of group.fields) {
      const def = catalog.fieldDefs[fieldKey];
      if (def?.audience === "client") keys.add(fieldKey);
    }
  }
  for (const editor of cc.editors ?? []) {
    for (const k of EDITOR_PARAM_KEYS[editor] ?? []) keys.add(k);
  }
  for (const k of STAFF_ONLY_PARAMS) keys.delete(k);
  return [...keys];
}

export function getClientReadonlyKeys(templateKey: string): string[] {
  const catalog = loadLegalActCatalog();
  const template = getLegalActTemplate(templateKey);
  const keys: string[] = [];
  for (const group of template.fieldGroups) {
    for (const fieldKey of group.fields) {
      const def = catalog.fieldDefs[fieldKey];
      if (def?.audience === "readonly") keys.push(fieldKey);
    }
  }
  return keys;
}

export function assertClientPatchAllowed(
  templateKey: string,
  partial: Record<string, unknown>,
): void {
  if (!isClientContributeEnabled(templateKey)) {
    throw new Error("client_contribute_disabled");
  }
  const allowed = new Set(getClientEditableKeys(templateKey));
  for (const key of Object.keys(partial)) {
    if (STAFF_ONLY_PARAMS.has(key) || !allowed.has(key)) {
      throw new Error(`client_contribute_forbidden_key:${key}`);
    }
  }
}

export function mergeClientContributionParams(
  templateKey: string,
  current: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  assertClientPatchAllowed(templateKey, patch);
  return { ...current, ...patch };
}

export function pickClientVisibleParams(
  templateKey: string,
  params: Record<string, unknown>,
): Record<string, unknown> {
  const keys = new Set([...getClientEditableKeys(templateKey), ...getClientReadonlyKeys(templateKey)]);
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    if (params[k] !== undefined) out[k] = params[k];
  }
  return out;
}