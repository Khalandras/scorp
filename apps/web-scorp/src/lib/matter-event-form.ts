export function parseMatterEventLabel(label: unknown): string | null {
  const s = String(label ?? "").trim();
  return s.length > 0 ? s : null;
}

export function parseMatterEventOccurredAt(raw: unknown, fallback: Date = new Date()): Date | null {
  const s = String(raw ?? "").trim();
  if (!s) return fallback;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}