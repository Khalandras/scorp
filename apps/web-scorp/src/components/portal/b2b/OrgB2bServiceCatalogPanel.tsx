"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { facadePortalB2b } from "@/content/facade";
import { formatOrgOfferingChipLabel, type OrgOfferingRow } from "@/lib/b2b/org-offering-line";
import type { B2bOfferingLineType } from "@/lib/b2b/b2b-line-types";
import type { OrgServiceOfferingApprovalStatus } from "@khalandras/db-scorp";

type Offering = OrgOfferingRow & {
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
  const [draft, setDraft] = useState({
    label: "",
    description: "",
    lineType: "money" as B2bOfferingLineType,
    unitPrice: "",
    discountPercent: "",
    quotaQuantity: "1",
    periodLabel: "mois",
    creditUsd: "",
    articleBody: "",
  });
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

  function buildPostBody() {
    const label = draft.label.trim();
    const description = draft.description.trim();
    const lt = draft.lineType;
    if (lt === "money") {
      const price = Number(draft.unitPrice);
      return { organizationId, label, description, lineType: lt, unitPrice: price };
    }
    if (lt === "discount") {
      const pct = Number(draft.discountPercent || draft.unitPrice);
      return {
        organizationId,
        label,
        description,
        lineType: lt,
        unitPrice: 0,
        termsJson: { discountPercent: pct, discountScope: description || undefined },
      };
    }
    if (lt === "in_kind_quota") {
      return {
        organizationId,
        label,
        description,
        lineType: lt,
        unitPrice: 0,
        termsJson: {
          quotaQuantity: Number(draft.quotaQuantity) || 1,
          periodLabel: draft.periodLabel || "mois",
          serviceLabel: label,
        },
      };
    }
    if (lt === "in_kind_credit") {
      const cap = Number(draft.creditUsd || draft.unitPrice);
      return {
        organizationId,
        label,
        description,
        lineType: lt,
        unitPrice: 0,
        termsJson: { creditAmountUsd: cap },
      };
    }
    return {
      organizationId,
      label,
      description,
      lineType: lt,
      unitPrice: 0,
      termsJson: { articleBody: draft.articleBody.trim() || description },
    };
  }

  async function createOffering() {
    const body = buildPostBody();
    if (!body.label) return;
    if (body.lineType === "money" && !Number.isFinite(Number(draft.unitPrice))) return;
    setBusy(true);
    await fetch("/api/portal/b2b/org-service-offerings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setDraft({
      label: "",
      description: "",
      lineType: "money",
      unitPrice: "",
      discountPercent: "",
      quotaQuantity: "1",
      periodLabel: "mois",
      creditUsd: "",
      articleBody: "",
    });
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
                {formatOrgOfferingChipLabel(o)} · {STATUS_LABEL[o.approvalStatus]}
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
        <select
          className="scorp-field w-full text-sm"
          value={draft.lineType}
          onChange={(e) => setDraft((d) => ({ ...d, lineType: e.target.value as B2bOfferingLineType }))}
        >
          <option value="money">{facadePortalB2b.lineTypeMoney}</option>
          <option value="discount">{facadePortalB2b.lineTypeDiscount}</option>
          <option value="in_kind_quota">{facadePortalB2b.lineTypeInKindQuota}</option>
          <option value="in_kind_credit">{facadePortalB2b.lineTypeInKindCredit}</option>
          <option value="custom_article">{facadePortalB2b.lineTypeCustomArticle}</option>
        </select>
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
        {draft.lineType === "money" ? (
          <input
            className="scorp-field w-32 text-sm"
            placeholder="USD"
            inputMode="numeric"
            value={draft.unitPrice}
            onChange={(e) => setDraft((d) => ({ ...d, unitPrice: e.target.value }))}
          />
        ) : null}
        {draft.lineType === "discount" ? (
          <input
            className="scorp-field w-24 text-sm"
            placeholder="%"
            inputMode="numeric"
            value={draft.discountPercent}
            onChange={(e) => setDraft((d) => ({ ...d, discountPercent: e.target.value }))}
          />
        ) : null}
        {draft.lineType === "in_kind_quota" ? (
          <div className="flex flex-wrap gap-2">
            <input
              className="scorp-field w-20 text-sm"
              placeholder="Qté"
              value={draft.quotaQuantity}
              onChange={(e) => setDraft((d) => ({ ...d, quotaQuantity: e.target.value }))}
            />
            <input
              className="scorp-field w-28 text-sm"
              placeholder="Période"
              value={draft.periodLabel}
              onChange={(e) => setDraft((d) => ({ ...d, periodLabel: e.target.value }))}
            />
          </div>
        ) : null}
        {draft.lineType === "in_kind_credit" ? (
          <input
            className="scorp-field w-32 text-sm"
            placeholder="Plafond USD"
            inputMode="numeric"
            value={draft.creditUsd}
            onChange={(e) => setDraft((d) => ({ ...d, creditUsd: e.target.value }))}
          />
        ) : null}
        {draft.lineType === "custom_article" ? (
          <textarea
            className="scorp-field w-full text-sm"
            rows={3}
            placeholder="Corps de l'article"
            value={draft.articleBody}
            onChange={(e) => setDraft((d) => ({ ...d, articleBody: e.target.value }))}
          />
        ) : null}
        <button type="button" disabled={busy} className="scorp-btn-primary text-sm" onClick={() => void createOffering()}>
          Enregistrer
        </button>
      </div>
    </div>
  );
}