const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;

export function normalizeLoginUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateLoginUsername(raw: string): string | null {
  const u = normalizeLoginUsername(raw);
  if (!USERNAME_RE.test(u)) {
    return "Identifiant invalide (3 à 32 caractères, lettres, chiffres, . _ -).";
  }
  return null;
}