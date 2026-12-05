/** Comparaisons livrables / epoch, sans dépendance fs (safe client). */

export function parseDeliverableTimestamp(
  value: Date | string | null | undefined,
): Date | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isDeliverablesFreshAtEpoch(
  epochIso: string | null | undefined,
  pdfUpdatedAt: Date | string | null | undefined,
  sheetUpdatedAt: Date | string | null | undefined,
): boolean {
  const raw = epochIso?.trim();
  if (!raw) return true;
  const epoch = new Date(raw);
  if (Number.isNaN(epoch.getTime())) return true;
  const pdfAt = parseDeliverableTimestamp(pdfUpdatedAt);
  const sheetAt = parseDeliverableTimestamp(sheetUpdatedAt);
  if (!pdfAt || !sheetAt) return false;
  const t = epoch.getTime();
  return pdfAt.getTime() >= t && sheetAt.getTime() >= t;
}