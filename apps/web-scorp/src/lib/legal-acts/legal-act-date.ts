const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

/** « 2027-01-02 » devient « 2 janvier 2027 ». Toute autre saisie est rendue telle quelle. */
export function formatActDate(value: unknown): string {
  const raw = String(value ?? "").trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  if (!m || !month) return raw;
  const day = Number(m[3]);
  return `${day === 1 ? "1er" : day} ${month} ${m[1]}`;
}

/** Référence stable, déduite de l'acte : aucune colonne à ajouter en base. */
export function legalActReference(act: { id: string; createdAt: Date }): string {
  return `SC-${act.createdAt.getUTCFullYear()}-${act.id.slice(-6).toUpperCase()}`;
}
