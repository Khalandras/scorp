"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatBordereauRangeToolbarLabel } from "@/lib/commis/format-bordereau-range-label";
import { addCalendarDaysIso } from "@/lib/commis/commis-week";
import {
  appendBaremeQueryToParams,
  commisBaremeExportFields,
  type CommisBaremeAmounts,
} from "@/lib/commis/commis-bareme";
import { CommisBordereauExport, type BordereauExportBody } from "@/components/portal/commis/CommisBordereauExport";

type Props = {
  weekStart: string;
  weekFrom: string;
  weekTo: string;
  rangeMode: boolean;
  view: "doj" | "control";
  canControlView: boolean;
  rowCount: number;
  catchUpHref: string;
  baremeAmounts: CommisBaremeAmounts;
  baremeCustomized: boolean;
};

export function CommisBordereauToolbar({
  weekStart,
  weekFrom,
  weekTo,
  rangeMode,
  view,
  canControlView,
  rowCount,
  catchUpHref,
  baremeAmounts,
  baremeCustomized,
}: Props) {
  const router = useRouter();
  const prev = addCalendarDaysIso(weekStart, -7);
  const next = addCalendarDaysIso(weekStart, 7);
  const anonymized = view === "doj";

  const baremeExport = baremeCustomized ? commisBaremeExportFields(baremeAmounts) : {};
  const exportBody: BordereauExportBody = rangeMode
    ? { weekFrom, weekTo, anonymized, ...baremeExport }
    : { weekStart, anonymized, ...baremeExport };

  function buildHref(patch: Record<string, string | undefined>) {
    const p = new URLSearchParams();
    if (rangeMode) {
      p.set("mode", "range");
      p.set("weekFrom", weekFrom);
      p.set("weekTo", weekTo);
    } else {
      p.set("week", weekStart);
    }
    p.set("view", view);
    appendBaremeQueryToParams(p, baremeAmounts, baremeCustomized);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) p.delete(k);
      else p.set(k, v);
    }
    return `/portal/tools/commis-bordereau?${p.toString()}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {!rangeMode ? (
          <>
            <Link href={buildHref({ week: prev })} className="scorp-link">
              ← Semaine précédente
            </Link>
            <Link href={buildHref({ week: next })} className="scorp-link">
              Semaine suivante →
            </Link>
          </>
        ) : null}
        <Link href={catchUpHref} className="scorp-link text-xs">
          Rattrapage rapide (52 sem. max)
        </Link>
        {rangeMode ? (
          <span className="text-xs text-[var(--scorp-muted)]">
            {formatBordereauRangeToolbarLabel(weekFrom, weekTo)}
          </span>
        ) : (
          <Link href={buildHref({ mode: "range", week: undefined, weekFrom: weekStart, weekTo: weekStart })} className="text-xs scorp-link">
            Mode plage…
          </Link>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[var(--scorp-muted)]">Affichage :</span>
        <button
          type="button"
          className={view === "doj" ? "text-[var(--scorp-gold)]" : "scorp-link"}
          onClick={() => router.push(buildHref({ view: "doj" }))}
        >
          DOJ (anonyme)
        </button>
        <span className="text-[var(--scorp-muted)]">/</span>
        <button
          type="button"
          className={
            view === "control"
              ? canControlView
                ? "text-[var(--scorp-gold)]"
                : "text-[var(--scorp-muted)]"
              : "scorp-link"
          }
          disabled={!canControlView}
          onClick={() => canControlView && router.push(buildHref({ view: "control" }))}
        >
          Contrôle cabinet
        </button>
      </div>
      <CommisBordereauExport body={exportBody} disabled={rowCount === 0} />
    </div>
  );
}