import { parseSaIbanInput } from "@/lib/banking/sa-iban";

export function resolveOptionalIbanPro(ibanPro: string | undefined | null):
  | { ibanPro: string | null; bankAccountHolder?: string | null }
  | { error: string } {
  const trimmed = String(ibanPro ?? "").trim();
  if (!trimmed) return { ibanPro: null };
  const parsed = parseSaIbanInput(trimmed);
  if (parsed.error) return { error: parsed.error };
  return { ibanPro: parsed.normalized };
}

export function resolveOptionalIbanPersonal(iban: string | undefined | null):
  | { ibanPersonal: string | null }
  | { error: string } {
  const trimmed = String(iban ?? "").trim();
  if (!trimmed) return { ibanPersonal: null };
  const parsed = parseSaIbanInput(trimmed);
  if (parsed.error) return { error: parsed.error };
  return { ibanPersonal: parsed.normalized };
}