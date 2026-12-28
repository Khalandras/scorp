/** IBAN professionnel / perso — État de San Andreas (RP Seven). Format LS + 10 chiffres. */

const NORMALIZED_RE = /^LS\d{10}$/;

export const SA_IBAN_INVALID_MESSAGE =
  "IBAN invalide : attendu LS## #### #### (ex. LS76 9659 9043).";

export function normalizeSaIban(input: string | null | undefined): string | null {
  const raw = String(input ?? "").trim();
  if (!raw) return null;
  const compact = raw.replace(/\s+/g, "").toUpperCase();
  return compact || null;
}

export function isValidSaIban(normalized: string | null | undefined): boolean {
  if (!normalized) return false;
  return NORMALIZED_RE.test(normalized);
}

/** Affichage contrat / PDF : LS76 9659 9043 */
export function formatSaIbanDisplay(normalized: string | null | undefined): string {
  const n = normalizeSaIban(normalized);
  if (!n || !isValidSaIban(n)) return "";
  return `${n.slice(0, 4)} ${n.slice(4, 8)} ${n.slice(8)}`;
}

/** Fiche structure : masque le bloc central. */
export function maskSaIbanDisplay(normalized: string | null | undefined): string {
  const n = normalizeSaIban(normalized);
  if (!n || !isValidSaIban(n)) return "";
  return `${n.slice(0, 4)} •••• ${n.slice(8)}`;
}

export function parseSaIbanInput(input: string | null | undefined): {
  normalized: string | null;
  error: string | null;
} {
  const normalized = normalizeSaIban(input);
  if (!normalized) return { normalized: null, error: null };
  if (!isValidSaIban(normalized)) {
    return { normalized: null, error: SA_IBAN_INVALID_MESSAGE };
  }
  return { normalized, error: null };
}