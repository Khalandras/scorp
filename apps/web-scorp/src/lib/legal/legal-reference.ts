const REF_PREFIX = /^(?:art\.?|article)\s*/i;

export function parseLegalReference(input: string): string | null {
  const t = input.trim();
  if (!t) return null;
  let core = t.replace(REF_PREFIX, "").trim();
  if (/^\d+(?:\.\d+)+$/.test(core)) return core;
  const m = t.match(/(?:art\.?|article)\s*(\d+(?:\.\d+)+)/i);
  if (m?.[1]) return m[1];
  if (/^\d+(?:\.\d+)*$/.test(t)) return t;
  return null;
}

export function referenceVariants(ref: string): string[] {
  const base = ref.replace(/^art\.?\s*/i, "").trim();
  return [`Art. ${base}`, `Article ${base}`, base, `Art. ${base.replace(/\./g, " ")}`];
}

export function normalizeReferenceForMatch(reference: string): string {
  const m = reference.match(/(\d+(?:\.\d+)+)/);
  return m?.[1] ?? reference;
}
