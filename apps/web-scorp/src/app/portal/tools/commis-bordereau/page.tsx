import Link from "next/link";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { CommisBordereauToolbar } from "@/components/portal/commis/CommisBordereauToolbar";
import { aggregateCommisBordereauActs, commisBordereauActsCabinetTotal } from "@/lib/commis/aggregate-commis-bordereau";
import { assignBordereauActPseudonyms } from "@/lib/commis/bordereau-privacy";
import {
  COMMIS_BAREME_QUERY,
  appendBaremeQueryToParams,
  commisBaremeLabelRows,
  parseCommisBaremeFromSearchParams,
} from "@/lib/commis/commis-bareme";
import { formatCommisAmount } from "@/lib/commis/commis-billing";
import {
  computeCommisCatchUpWeekRange,
  fetchCommisBordereauRows,
  fetchCommisBordereauRowsForRange,
} from "@/lib/commis/fetch-commis-bordereau";
import {
  formatBordereauRangeCoverageLabel,
  formatBordereauRangeToolbarLabel,
} from "@/lib/commis/format-bordereau-range-label";
import { formatWeekLabelFr, mondayOfWeekParis, parseWeekStart } from "@/lib/commis/commis-week";
import { canViewAllMatters } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { honorairesBaremeCommis, formatUsd } from "@/content/honoraires";
import { SiteRole } from "@khalandras/db-scorp";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Attente",
  YES: "Oui",
  NO: "Non",
};

export default async function CommisBordereauPage({
  searchParams,
}: {
  searchParams: Promise<{
    week?: string;
    weekFrom?: string;
    weekTo?: string;
    mode?: string;
    view?: string;
    bCmp?: string;
    bPlea?: string;
    bProc?: string;
  }>;
}) {
  const { user } = await requireUser();
  if (!canViewAllMatters(user)) notFound();

  const sp = await searchParams;
  const { amounts: baremeAmounts, customized: baremeCustomized } = parseCommisBaremeFromSearchParams(sp);
  const rangeMode = sp.mode === "range" && sp.weekFrom && sp.weekTo;
  const catchUp = await computeCommisCatchUpWeekRange();
  const catchUpParams = new URLSearchParams({
    mode: "range",
    weekFrom: catchUp.weekFrom,
    weekTo: catchUp.weekTo,
    view: sp.view === "control" ? "control" : "doj",
  });
  appendBaremeQueryToParams(catchUpParams, baremeAmounts, baremeCustomized);
  const catchUpHref = `/portal/tools/commis-bordereau?${catchUpParams.toString()}`;

  const weekStart =
    sp.week && parseWeekStart(sp.week) ? sp.week : mondayOfWeekParis(new Date());

  const weekFrom =
    sp.weekFrom && parseWeekStart(sp.weekFrom) ? sp.weekFrom : weekStart;
  const weekTo = sp.weekTo && parseWeekStart(sp.weekTo) ? sp.weekTo : weekFrom;
  const rangeOrderInvalid = Boolean(rangeMode && weekFrom.localeCompare(weekTo) > 0);
  const rangeCoverageLabel = rangeMode
    ? formatBordereauRangeCoverageLabel(weekFrom, weekTo)
    : null;

  const rawRows =
    rangeOrderInvalid
      ? []
      : rangeMode
        ? await fetchCommisBordereauRowsForRange(weekFrom, weekTo, baremeAmounts)
        : await fetchCommisBordereauRows(weekStart, baremeAmounts);

  const view = sp.view === "control" && hasMinRole(user.siteRole, SiteRole.MANAGER) ? "control" : "doj";
  const acts = aggregateCommisBordereauActs(rawRows, baremeAmounts);
  const rows = assignBordereauActPseudonyms(acts, view === "doj");
  const total = commisBordereauActsCabinetTotal(acts);
  const pending = acts.some((r) => r.hasPending);
  const attendeeCount = rawRows.length;
  const canControlView = hasMinRole(user.siteRole, SiteRole.MANAGER);
  const baremeLabels = commisBaremeLabelRows(baremeAmounts);

  const periodLabel = rangeMode
    ? formatBordereauRangeToolbarLabel(weekFrom, weekTo)
    : formatWeekLabelFr(weekStart);

  const defaultBaremeHrefParams = new URLSearchParams();
  if (rangeMode) {
    defaultBaremeHrefParams.set("mode", "range");
    defaultBaremeHrefParams.set("weekFrom", weekFrom);
    defaultBaremeHrefParams.set("weekTo", weekTo);
  } else {
    defaultBaremeHrefParams.set("week", weekStart);
  }
  defaultBaremeHrefParams.set("view", view);
  const defaultBaremeHref = `/portal/tools/commis-bordereau?${defaultBaremeHrefParams.toString()}`;

  return (
    <PortalPageFrame
      title="Bordereau commis"
      kicker="Cabinet"
      headingLayout="inline"
      subtitle={<span className="text-[var(--scorp-muted)]">Indemnités DOJ · {periodLabel}</span>}
    >
      {rangeCoverageLabel ? (
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">{rangeCoverageLabel}</p>
      ) : null}
      {rangeOrderInvalid ? (
        <p className="mt-2 text-xs text-red-400">
          La semaine de début doit être antérieure ou égale à la semaine de fin.
        </p>
      ) : null}
      {baremeCustomized ? (
        <p className="mt-1 text-xs text-[var(--scorp-gold)]">
          Barème personnalisé pour cet affichage et les exports.{" "}
          {canControlView ? (
            <Link href={defaultBaremeHref} className="scorp-link">
              Revenir au barème fichier
            </Link>
          ) : null}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-[var(--scorp-muted)]">
        Semaine calée sur la <strong className="font-normal text-[var(--scorp-fg)]">clôture</strong> du dossier
        commis. Les affaires encore ouvertes n&apos;y figurent pas ; à la clôture, toutes les présences du dossier
        sont prises en compte.
      </p>
      {rawRows.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--scorp-muted)]">
          Aucun dossier commis clôturé sur cette période.{" "}
          <Link href="/portal/matters?origin=COMMIS_OFFICE&assigned=all" className="scorp-link">
            Dossiers commis
          </Link>
        </p>
      ) : (
        <p className="mt-2 text-xs text-[var(--scorp-muted)]">
          {acts.length} acte{acts.length > 1 ? "s" : ""} · {attendeeCount} avocat
          {attendeeCount > 1 ? "s" : ""} enregistré{attendeeCount > 1 ? "s" : ""} sur la période.
        </p>
      )}

      <form className="portal-card mt-4 flex flex-wrap items-end gap-3 p-4 text-sm" method="get">
        <input type="hidden" name="view" value={view} />
        {baremeCustomized ? (
          <>
            <input type="hidden" name={COMMIS_BAREME_QUERY.comparution} value={baremeAmounts.comparution} />
            <input type="hidden" name={COMMIS_BAREME_QUERY.plea} value={baremeAmounts.plea} />
            <input type="hidden" name={COMMIS_BAREME_QUERY.proces} value={baremeAmounts.proces} />
          </>
        ) : null}
        {rangeMode ? (
          <>
            <input type="hidden" name="mode" value="range" />
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--scorp-muted)]">Semaine début (lundi)</span>
              <input name="weekFrom" type="date" defaultValue={weekFrom} className="w-auto" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--scorp-muted)]">
                Semaine de fin (lundi de la dernière semaine incluse)
              </span>
              <input name="weekTo" type="date" defaultValue={weekTo} className="w-auto" />
            </label>
          </>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[var(--scorp-muted)]">Semaine (lundi)</span>
            <input name="week" type="date" defaultValue={weekStart} className="w-auto" />
          </label>
        )}
        <button type="submit" className="scorp-btn-secondary px-3 py-1.5 text-xs">
          Appliquer
        </button>
        {rangeMode ? (
          <Link href={`/portal/tools/commis-bordereau?week=${weekStart}&view=${view}`} className="text-xs scorp-link">
            Revenir à une semaine
          </Link>
        ) : (
          <Link
            href={`/portal/tools/commis-bordereau?mode=range&weekFrom=${weekStart}&weekTo=${weekStart}&view=${view}`}
            className="text-xs scorp-link"
          >
            Plage de semaines
          </Link>
        )}
      </form>

      {canControlView ? (
        <form className="portal-card mt-4 flex flex-wrap items-end gap-3 p-4 text-sm" method="get">
          <input type="hidden" name="view" value={view} />
          {rangeMode ? (
            <>
              <input type="hidden" name="mode" value="range" />
              <input type="hidden" name="weekFrom" value={weekFrom} />
              <input type="hidden" name="weekTo" value={weekTo} />
            </>
          ) : (
            <input type="hidden" name="week" value={weekStart} />
          )}
          <p className="w-full text-xs text-[var(--scorp-muted)]">
            Ajuster le barème DOJ pour cette page et les exports (sans modifier les montants sur les dossiers).
          </p>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[var(--scorp-muted)]">Comparution ($)</span>
            <input
              name={COMMIS_BAREME_QUERY.comparution}
              type="number"
              min={0}
              step={1}
              defaultValue={baremeAmounts.comparution}
              className="w-28"
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[var(--scorp-muted)]">Plea ($)</span>
            <input
              name={COMMIS_BAREME_QUERY.plea}
              type="number"
              min={0}
              step={1}
              defaultValue={baremeAmounts.plea}
              className="w-28"
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[var(--scorp-muted)]">Procès ($)</span>
            <input
              name={COMMIS_BAREME_QUERY.proces}
              type="number"
              min={0}
              step={1}
              defaultValue={baremeAmounts.proces}
              className="w-28"
              required
            />
          </label>
          <button type="submit" className="scorp-btn-primary px-3 py-1.5 text-xs">
            Appliquer le barème
          </button>
          {baremeCustomized ? (
            <Link href={defaultBaremeHref} className="text-xs scorp-link">
              Réinitialiser
            </Link>
          ) : null}
        </form>
      ) : null}

      <div className="mt-4">
        <CommisBordereauToolbar
          weekStart={weekStart}
          weekFrom={weekFrom}
          weekTo={weekTo}
          rangeMode={Boolean(rangeMode)}
          view={view}
          canControlView={canControlView}
          rowCount={acts.length}
          catchUpHref={catchUpHref}
          baremeAmounts={baremeAmounts}
          baremeCustomized={baremeCustomized}
        />
      </div>

      <div className="portal-card mt-6 overflow-x-auto p-4">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="text-[var(--scorp-muted)]">
            <tr className="border-b border-[var(--portal-border)]">
              <th className="py-2 pr-2">Date</th>
              <th className="py-2 pr-2">Avocat</th>
              <th className="py-2 pr-2">Personne assistée</th>
              <th className="py-2 pr-2">Réf.</th>
              <th className="py-2 pr-2">Lieu</th>
              <th className="py-2 pr-2">Actes</th>
              <th className="py-2 text-right">Montant</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-4 text-[var(--scorp-muted)]">
                  Aucune présence sur cette période.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.actId} className="border-b border-[var(--portal-border)]/60">
                  <td className="py-2 pr-2 whitespace-nowrap">
                    {row.startedAt.toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}
                  </td>
                  <td className="py-2 pr-2">{row.displayLawyers}</td>
                  <td className="py-2 pr-2">{row.displayClientName}</td>
                  <td className="py-2 pr-2 font-mono">{row.matterNumber}</td>
                  <td className="py-2 pr-2">{row.location}</td>
                  <td className="py-2 pr-2">
                    {row.actComparution ? "Comp." : "—"} · plea {STATUS_LABEL[row.pleaStatus]} · procès{" "}
                    {STATUS_LABEL[row.trialStatus]}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">
                    {row.breakdown.total > 0
                      ? row.hasPending
                        ? `${formatUsd(row.breakdown.total)}*`
                        : formatUsd(row.breakdown.total)
                      : formatCommisAmount(null)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm font-medium text-white">Total cabinet : {formatUsd(total)}</p>
      <p className="mt-2 text-xs text-[var(--scorp-muted)]">{honorairesBaremeCommis.intro}</p>
      <ul className="mt-2 list-disc pl-5 text-xs text-[var(--scorp-muted)]">
        {baremeLabels.map((r) => (
          <li key={r.id}>
            {r.label} : {formatUsd(r.amount)}
          </li>
        ))}
      </ul>
      {pending ? (
        <p className="mt-4 text-xs text-[var(--scorp-gold)]">
          * Actes en attente de qualification (plea / procès) : montants partiels uniquement.
        </p>
      ) : null}
    </PortalPageFrame>
  );
}