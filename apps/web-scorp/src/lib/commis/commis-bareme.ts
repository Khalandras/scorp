import { honorairesBaremeCommis } from "@/content/honoraires";

export type CommisBaremeAmounts = {
  comparution: number;
  plea: number;
  proces: number;
};

export function defaultCommisBaremeAmounts(): CommisBaremeAmounts {
  const map = Object.fromEntries(honorairesBaremeCommis.rows.map((r) => [r.id, r.amount]));
  return {
    comparution: map.comparution ?? 5000,
    plea: map.plea ?? 3000,
    proces: map.proces ?? 10000,
  };
}

function parsePositiveInt(raw: string | undefined): number | null {
  if (raw === undefined || raw.trim() === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return null;
  return n;
}

export function resolveCommisBaremeAmounts(partial?: Partial<CommisBaremeAmounts>): CommisBaremeAmounts {
  const base = defaultCommisBaremeAmounts();
  return {
    comparution: partial?.comparution ?? base.comparution,
    plea: partial?.plea ?? base.plea,
    proces: partial?.proces ?? base.proces,
  };
}

export const COMMIS_BAREME_QUERY = {
  comparution: "bCmp",
  plea: "bPlea",
  proces: "bProc",
} as const;

export function parseCommisBaremeFromSearchParams(
  sp: Record<string, string | undefined>,
): { amounts: CommisBaremeAmounts; customized: boolean } {
  const cmp = parsePositiveInt(sp[COMMIS_BAREME_QUERY.comparution]);
  const plea = parsePositiveInt(sp[COMMIS_BAREME_QUERY.plea]);
  const proc = parsePositiveInt(sp[COMMIS_BAREME_QUERY.proces]);
  const customized = cmp !== null || plea !== null || proc !== null;
  return {
    customized,
    amounts: resolveCommisBaremeAmounts({
      comparution: cmp ?? undefined,
      plea: plea ?? undefined,
      proces: proc ?? undefined,
    }),
  };
}

export function commisBaremeExportFields(amounts: CommisBaremeAmounts) {
  return {
    baremeComparution: amounts.comparution,
    baremePlea: amounts.plea,
    baremeProces: amounts.proces,
  };
}

export function parseCommisBaremeFromExportBody(body: {
  baremeComparution?: number;
  baremePlea?: number;
  baremeProces?: number;
}): CommisBaremeAmounts {
  return resolveCommisBaremeAmounts({
    comparution: body.baremeComparution,
    plea: body.baremePlea,
    proces: body.baremeProces,
  });
}

export function commisBaremeLabelRows(
  amounts: CommisBaremeAmounts,
): { id: "comparution" | "plea" | "proces"; label: string; amount: number }[] {
  const labels = Object.fromEntries(honorairesBaremeCommis.rows.map((r) => [r.id, r.label]));
  return [
    { id: "comparution", label: labels.comparution ?? "Comparution", amount: amounts.comparution },
    { id: "plea", label: labels.plea ?? "Plea", amount: amounts.plea },
    { id: "proces", label: labels.proces ?? "Procès", amount: amounts.proces },
  ];
}

export function appendBaremeQueryToParams(
  p: URLSearchParams,
  amounts: CommisBaremeAmounts,
  customized: boolean,
): void {
  if (!customized) return;
  p.set(COMMIS_BAREME_QUERY.comparution, String(amounts.comparution));
  p.set(COMMIS_BAREME_QUERY.plea, String(amounts.plea));
  p.set(COMMIS_BAREME_QUERY.proces, String(amounts.proces));
}