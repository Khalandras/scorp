import { randomUUID } from "node:crypto";
import type { LedgerObservation } from "@/lib/ledger/ledger-edge-types";

export function parseObservationsJson(raw: unknown): LedgerObservation[] {
  if (!Array.isArray(raw)) return [];
  const out: LedgerObservation[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    if (typeof o.note !== "string") continue;
    out.push({
      id: typeof o.id === "string" ? o.id : randomUUID(),
      date: typeof o.date === "string" ? o.date : new Date().toISOString(),
      note: o.note,
      authorUserId: typeof o.authorUserId === "string" ? o.authorUserId : "",
    });
  }
  return out;
}

export function appendObservation(
  existing: unknown,
  observation: { note: string; date?: string; authorUserId: string },
): LedgerObservation[] {
  const list = parseObservationsJson(existing);
  list.push({
    id: randomUUID(),
    date: observation.date ?? new Date().toISOString(),
    note: observation.note.trim(),
    authorUserId: observation.authorUserId,
  });
  return list;
}