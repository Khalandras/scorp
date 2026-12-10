"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  approveB2bCabinetForm,
  approveOrgServiceOfferingForm,
  rejectB2bCabinetForm,
  rejectOrgServiceOfferingForm,
} from "@/app/admin-actions";
import { AdminStatusBadge } from "@/components/admin/AdminStatusBadge";
import {
  cabinetVisaStatusLabel,
  interOrgAgreementStatusLabel,
} from "@/lib/admin/admin-labels";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";
import { haystackIncludes } from "@/lib/portal/search-normalize";
import type { InterOrgAgreementStatus, InterOrgCabinetVisaStatus } from "@khalandras/db-scorp";

export type AdminB2bAgreementRow = {
  id: string;
  title: string;
  reference: string;
  status: InterOrgAgreementStatus;
  cabinetVisaStatus: InterOrgCabinetVisaStatus;
  submittedToCabinetAt: string | null;
  authorOrgName: string;
  counterpartyOrgName: string;
  payerOrgName: string;
  cabinetDecisionNote: string | null;
  canDecide: boolean;
  sheetPageHref: string;
};

export type AdminB2bOfferingRow = {
  id: string;
  label: string;
  description: string | null;
  unitPrice: string;
  orgName: string;
};

export function AdminB2bAgreementsPanel({
  mode,
  agreements,
  offerings,
}: {
  mode: "agreements" | "offerings";
  agreements: AdminB2bAgreementRow[];
  offerings: AdminB2bOfferingRow[];
}) {
  const [query, setQuery] = useState("");

  const filteredAgreements = useMemo(() => {
    const q = query.trim();
    if (!q) return agreements;
    return agreements.filter((ag) =>
      haystackIncludes(
        [ag.title, ag.reference, ag.authorOrgName, ag.counterpartyOrgName, ag.payerOrgName].join(" "),
        q,
      ),
    );
  }, [agreements, query]);

  const filteredOfferings = useMemo(() => {
    const q = query.trim();
    if (!q) return offerings;
    return offerings.filter((o) =>
      haystackIncludes([o.label, o.orgName, o.description ?? ""].join(" "), q),
    );
  }, [offerings, query]);

  return (
    <div className="mt-6">
      <LiveSearchInput
        value={query}
        onChange={setQuery}
        matchCount={mode === "offerings" ? filteredOfferings.length : filteredAgreements.length}
        totalCount={mode === "offerings" ? offerings.length : agreements.length}
        placeholder={mode === "offerings" ? "Rechercher une offre…" : "Titre, référence, structures…"}
        className="max-w-md"
      />

      {mode === "offerings" ? (
        <ul className="mt-4 space-y-3">
          {filteredOfferings.length === 0 ? (
            <li className="text-sm text-[var(--scorp-muted)]">Aucune offre en attente.</li>
          ) : (
            filteredOfferings.map((o) => (
              <li key={o.id} className="portal-card portal-card--holo space-y-2 p-4 text-sm">
                <p className="text-white">{o.label}</p>
                <p className="text-xs text-[var(--scorp-muted)]">
                  {o.orgName} · {o.unitPrice} USD
                </p>
                {o.description ? <p className="text-[var(--scorp-muted)]">{o.description}</p> : null}
                <div className="flex flex-wrap gap-4">
                  <form action={approveOrgServiceOfferingForm} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="offeringId" value={o.id} />
                    <input name="resolutionNote" placeholder="Note (optionnel)" className="scorp-field text-sm" />
                    <button type="submit" className="scorp-btn-primary text-sm">
                      Approuver libellé
                    </button>
                  </form>
                  <form action={rejectOrgServiceOfferingForm} className="flex flex-1 flex-wrap items-end gap-2">
                    <input type="hidden" name="offeringId" value={o.id} />
                    <input
                      name="resolutionNote"
                      placeholder="Motif du refus"
                      className="scorp-field min-w-[12rem] flex-1 text-sm"
                    />
                    <button type="submit" className="scorp-btn-secondary text-sm">
                      Refuser
                    </button>
                  </form>
                </div>
              </li>
            ))
          )}
        </ul>
      ) : (
        <ul className="mt-4 space-y-3">
          {filteredAgreements.length === 0 ? (
            <li className="text-sm text-[var(--scorp-muted)]">Aucune convention.</li>
          ) : (
            filteredAgreements.map((ag) => {
              const statusBadge = interOrgAgreementStatusLabel(ag.status);
              const visaBadge =
                ag.cabinetVisaStatus === "PENDING" ||
                ag.cabinetVisaStatus === "GRANTED" ||
                ag.cabinetVisaStatus === "DENIED"
                  ? cabinetVisaStatusLabel(ag.cabinetVisaStatus)
                  : null;
              return (
                <li key={ag.id} className="portal-card portal-card--holo space-y-3 p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-white">{ag.title}</p>
                    <div className="flex flex-wrap gap-1">
                      <AdminStatusBadge label={statusBadge.label} tone={statusBadge.tone} />
                      {visaBadge ? (
                        <AdminStatusBadge label={visaBadge.label} tone={visaBadge.tone} />
                      ) : null}
                    </div>
                  </div>
                  <p className="text-xs text-[var(--scorp-muted)]">
                    {ag.reference}
                    {ag.submittedToCabinetAt
                      ? ` · soumise ${new Date(ag.submittedToCabinetAt).toLocaleDateString("fr-FR")}`
                      : ""}
                  </p>
                  <p className="text-[var(--scorp-muted)]">
                    {ag.authorOrgName} ↔ {ag.counterpartyOrgName} · payeur {ag.payerOrgName}
                  </p>
                  <p className="flex flex-wrap gap-2 text-xs">
                    <a href={ag.sheetPageHref} className="scorp-link" target="_blank" rel="noreferrer">
                      Page JPEG
                    </a>
                    <Link href={`/portal/conventions/${ag.id}`} className="scorp-link">
                      Fiche portail
                    </Link>
                  </p>
                  {ag.canDecide ? (
                    <div className="flex flex-wrap gap-4">
                      <form action={approveB2bCabinetForm} className="flex flex-wrap items-end gap-2">
                        <input type="hidden" name="agreementId" value={ag.id} />
                        <input name="resolutionNote" placeholder="Note (optionnel)" className="scorp-field text-sm" />
                        <button type="submit" className="scorp-btn-primary text-sm">
                          Valider
                        </button>
                      </form>
                      <form action={rejectB2bCabinetForm} className="flex flex-1 flex-wrap items-end gap-2">
                        <input type="hidden" name="agreementId" value={ag.id} />
                        <input
                          name="resolutionNote"
                          placeholder="Motif du refus"
                          className="scorp-field min-w-[12rem] flex-1 text-sm"
                        />
                        <button type="submit" className="scorp-btn-secondary text-sm">
                          Refuser
                        </button>
                      </form>
                    </div>
                  ) : ag.cabinetDecisionNote ? (
                    <p className="text-[var(--scorp-muted)]">{ag.cabinetDecisionNote}</p>
                  ) : null}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}