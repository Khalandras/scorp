"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { facadePortalB2b } from "@/content/facade";
import type { OrgServiceOfferingApprovalStatus } from "@khalandras/db-scorp";

type Offering = {
  id: string;
  label: string;
  description: string;
  unitPrice: number;
  unit: string;
  active: boolean;
  approvalStatus: OrgServiceOfferingApprovalStatus;
};

const STATUS_LABEL: Record<OrgServiceOfferingApprovalStatus, string> = {
  DRAFT: facadePortalB2b.offeringStatusDraft,
  PENDING_CABINET: facadePortalB2b.offeringStatusPending,
  APPROVED: facadePortalB2b.offeringStatusApproved,
  REJECTED: facadePortalB2b.offeringStatusRejected,
};

export function OrgB2bServiceCatalogPanel({ organizationId }: { organizationId: string }) {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [draft, setDraft] = useState({ label: "", description: "", unitPrice: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/b2b/org-service-offerings?organizationId=${encodeURIComponent(organizationId)}`);
    if (!res.ok) return;
    const data = await res.json();
    setOfferings(data.offerings as Offering[]);
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createOffering() {
    const price = Number(draft.unitPrice);
    if (!draft.label.trim() || !Number.isFinite(price)) return;
    setBusy(true);
    await fetch("/api/portal/b2b/org-service-offerings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationId,
        label: draft.label.trim(),
        description: draft.description.trim(),
        unitPrice: price,
      }),
    });
    setDraft({ label: "", description: "", unitPrice: "" });
    setBusy(false);
    await load();
  }

  async function submitCabinet(id: string) {
    setBusy(true);
    await fetch(`/api/portal/b2b/org-service-offerings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit_cabinet" }),
    });
    setBusy(false);
    await load();
  }

  async function remove(id: string) {
    setBusy(true);
    await fetch(`/api/portal/b2b/org-service-offerings/${id}`, { method: "DELETE" });
    setBusy(false);
    await load();
  }

  return (
    <div className="portal-card space-y-4 p-4">
      <div>
        <h3 className="text-sm font-medium text-white">{facadePortalB2b.catalogPageTitle}</h3>
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">{facadePortalB2b.catalogPageLead}</p>
      </div>
      <ul className="space-y-3 text-sm">
        {offerings.length === 0 ? (
          <li className="text-[var(--scorp-muted)]">Aucune offre enregistrée.</li>
        ) : (
          offerings.map((o) => (
            <li key={o.id} className="rounded border border-[var(--scorp-border)] px-3 py-2">
              <p className="text-white">{o.label}</p>
              {o.description ? <p className="text-xs text-[var(--scorp-muted)]">{o.description}</p> : null}
              <p className="text-xs text-[var(--scorp-muted)]">
                {o.unitPrice} USD · {STATUS_LABEL[o.approvalStatus]}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {o.approvalStatus === "APPROVED" ? (
                  <Link
                    href={`/portal/conventions/new?authorOrgId=${encodeURIComponent(organizationId)}`}
                    className="scorp-btn-secondary text-xs"
                  >
                    {facadePortalB2b.offeringApprovedUseInContract}
                  </Link>
                ) : null}
                {(o.approvalStatus === "DRAFT" || o.approvalStatus === "REJECTED") && (
                  <button
                    type="button"
                    disabled={busy}
                    className="scorp-btn-secondary text-xs"
                    onClick={() => void submitCabinet(o.id)}
                  >
                    {facadePortalB2b.offeringSubmitCabinet}
                  </button>
                )}
                <button type="button" disabled={busy} className="text-xs text-red-300 underline" onClick={() => void remove(o.id)}>
                  Supprimer
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
      <div className="space-y-2 border-t border-[var(--scorp-border)] pt-3">
        <p className="text-xs text-[var(--scorp-muted)]">Nouvelle offre</p>
        <input
          className="scorp-field w-full text-sm"
          placeholder="Libellé (précis, juridique)"
          value={draft.label}
          onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
        />
        <textarea
          className="scorp-field w-full text-sm"
          rows={2}
          placeholder="Description / conditions (optionnel)"
          value={draft.description}
          onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
        />
        <input
          className="scorp-field w-32 text-sm"
          placeholder="USD"
          inputMode="numeric"
          value={draft.unitPrice}
          onChange={(e) => setDraft((d) => ({ ...d, unitPrice: e.target.value }))}
        />
        <button type="button" disabled={busy} className="scorp-btn-primary text-sm" onClick={() => void createOffering()}>
          Enregistrer
        </button>
      </div>
    </div>
  );
}