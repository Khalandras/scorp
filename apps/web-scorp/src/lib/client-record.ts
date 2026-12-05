/**
 * Nomenclature affichage : premier mot capitalisé, reste en majuscules.
 */
export function formatPersonName(raw: string): string {
  const t = raw.trim().replace(/\s+/g, " ");
  if (!t) return t;
  const parts = t.split(" ");
  if (parts.length === 1) {
    return capitalizeWord(parts[0]!);
  }
  const first = capitalizeWord(parts[0]!);
  const rest = parts.slice(1).map((p) => p.toUpperCase()).join(" ");
  return `${first} ${rest}`;
}

function capitalizeWord(w: string): string {
  const lower = w.toLocaleLowerCase("fr-FR");
  return lower.charAt(0).toLocaleUpperCase("fr-FR") + lower.slice(1);
}
