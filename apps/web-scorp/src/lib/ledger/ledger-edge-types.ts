import type {
  LedgerAlertLevel,
  LedgerCertainty,
  LedgerEdgeCategory,
} from "@khalandras/db-scorp";

export type { LedgerAlertLevel, LedgerCertainty, LedgerEdgeCategory };

export type LedgerObservation = {
  id: string;
  date: string;
  note: string;
  authorUserId: string;
};

export const TERRITORY_PALETTE = [
  "#D4AF37",
  "#22D3EE",
  "#F43F5E",
  "#10B981",
  "#A855F7",
  "#F59E0B",
  "#3B82F6",
  "#94A3B8",
] as const;

export function territoryColorForNodeKey(nodeKey: string): string {
  let h = 0;
  for (let i = 0; i < nodeKey.length; i += 1) {
    h = (h * 31 + nodeKey.charCodeAt(i)) | 0;
  }
  return TERRITORY_PALETTE[Math.abs(h) % TERRITORY_PALETTE.length]!;
}

export type LedgerSinceFilter = "24h" | "7d" | "all";

export function sinceToDate(since: LedgerSinceFilter): Date | null {
  if (since === "all") return null;
  const ms = since === "24h" ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  return new Date(Date.now() - ms);
}