import { formatUsd } from "@/content/honoraires";
import {
  commisBaremeLabelRows,
  defaultCommisBaremeAmounts,
  type CommisBaremeAmounts,
} from "@/lib/commis/commis-bareme";
import { brand } from "@/content/brand";
import { loadContractTheme } from "@/lib/contracts/content-loader";
import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import type { BordereauActPrivacyRow } from "@/lib/commis/bordereau-privacy";
import { commisBordereauActsCabinetTotal } from "@/lib/commis/aggregate-commis-bordereau";
import { formatWeekLabelFr } from "@/lib/commis/commis-week";
import { groupBordereauRowsByWeek } from "@/lib/commis/fetch-commis-bordereau";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "En attente",
  YES: "Oui",
  NO: "Non",
};

function fmtDt(d: Date): string {
  return d.toLocaleString("fr-FR", { timeZone: "Europe/Paris" });
}

function actCell(row: BordereauActPrivacyRow): string {
  const cmp = row.actComparution ? "✓" : "—";
  const plea = STATUS_LABEL[row.pleaStatus] ?? row.pleaStatus;
  const trial = STATUS_LABEL[row.trialStatus] ?? row.trialStatus;
  return `${cmp} · plea ${plea} · procès ${trial}`;
}

function rowHtml(row: BordereauActPrivacyRow): string {
  const amount =
    row.breakdown.total > 0
      ? row.hasPending
        ? `${formatUsd(row.breakdown.total)}*`
        : formatUsd(row.breakdown.total)
      : "—";

  return `<tr>
    <td>${escapeHtml(fmtDt(row.startedAt))}</td>
    <td>${escapeHtml(row.displayLawyers)}</td>
    <td>${escapeHtml(row.displayClientName)}</td>
    <td>${escapeHtml(row.matterNumber)}</td>
    <td>${escapeHtml(row.location)}</td>
    <td>${escapeHtml(actCell(row))}</td>
    <td class="num">${escapeHtml(amount)}</td>
  </tr>`;
}

export type RenderBordereauInput = {
  weekFrom: string;
  weekTo: string;
  rows: BordereauActPrivacyRow[];
  anonymized: boolean;
  bareme?: CommisBaremeAmounts;
};

export function renderCommisBordereauHtml(input: RenderBordereauInput): string {
  const theme = loadContractTheme();
  const cab = theme.brand.cabinetName;
  const grouped = groupBordereauRowsByWeek(input.rows);
  const isRange = input.weekFrom !== input.weekTo;
  const periodLabel = isRange
    ? `${formatWeekLabelFr(input.weekFrom)} → ${formatWeekLabelFr(input.weekTo)}`
    : formatWeekLabelFr(input.weekFrom);

  const sections = grouped
    .map(({ weekStart, rows }) => {
      const weekTotal = commisBordereauActsCabinetTotal(rows);
      const body = rows.map(rowHtml).join("") || `<tr><td colspan="7">Aucune présence.</td></tr>`;
      return `<section class="week-block">
        <h2>${escapeHtml(formatWeekLabelFr(weekStart))}</h2>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Avocat</th>
              <th>Personne assistée</th>
              <th>Réf.</th>
              <th>Lieu</th>
              <th>Actes</th>
              <th>Montant</th>
            </tr>
          </thead>
          <tbody>${body}</tbody>
        </table>
        <p class="week-total">Sous-total : ${formatUsd(weekTotal)}</p>
      </section>`;
    })
    .join("");

  const total = commisBordereauActsCabinetTotal(input.rows);
  const bareme = input.bareme ?? defaultCommisBaremeAmounts();
  const baremeLines = commisBaremeLabelRows(bareme)
    .map((r) => `${escapeHtml(r.label)} : ${formatUsd(r.amount)}`)
    .join(" · ");

  const pendingNote = input.rows.some((r) => r.hasPending)
    ? `<p class="note">* Lignes avec plea ou procès encore en attente : montants partiels hors actes non qualifiés.</p>`
    : "";

  const privacyNote = input.anonymized
    ? `<p class="note">Version DOJ : identités des personnes assistées remplacées par des pseudonymes.</p>`
    : `<p class="note">Version contrôle cabinet : noms réels.</p>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="scorp-raster-profile" content="bordereau" />
  <title>Bordereau commis · ${escapeHtml(periodLabel)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", system-ui, sans-serif; font-size: 10pt; color: #1a1a1a; margin: 0; padding: 24px; background: #faf9f6; }
    h1 { font-size: 15pt; margin: 0 0 4px; font-weight: 600; color: #3d2f0a; }
    .cabinet { color: #5c5346; font-size: 9pt; }
    h2 { font-size: 11pt; margin: 20px 0 8px; color: #3d2f0a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
    th, td { border: 1px solid #c9b896; padding: 4px 6px; vertical-align: top; text-align: left; }
    th { background: #efe6d4; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.02em; color: #3d2f0a; }
    td.num { text-align: right; white-space: nowrap; }
    .total { margin-top: 16px; font-size: 11pt; font-weight: 600; }
    .week-total { font-size: 9pt; color: #333; margin: 0 0 8px; }
    .note { margin-top: 8px; font-size: 8pt; color: #555; }
    .bareme { margin-top: 8px; font-size: 8pt; color: #555; }
  </style>
</head>
<body>
  <h1>${escapeHtml(cab)} · Bordereau commis d'office</h1>
  <p class="cabinet">${escapeHtml(brand.legalName)} · ${escapeHtml(periodLabel)}</p>
  ${sections || `<p>Aucune présence sur la période.</p>`}
  <p class="total">Total cabinet (actes qualifiés) : ${formatUsd(total)}</p>
  <p class="bareme">Barème commis : ${baremeLines}</p>
  ${pendingNote}
  ${privacyNote}
</body>
</html>`;
}