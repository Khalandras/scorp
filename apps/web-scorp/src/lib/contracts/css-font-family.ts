/** Utilitaire client-safe (pas de fs) pour polices script. */
export function cssFontFamily(family: string): string {
  const safe = family.replace(/["']/g, "").trim();
  if (!safe) return "'Caveat', cursive";
  const escaped = safe.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  return `'${escaped}', cursive`;
}