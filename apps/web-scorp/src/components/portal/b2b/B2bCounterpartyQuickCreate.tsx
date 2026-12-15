"use client";

import { useState } from "react";
import { facadePortalB2b } from "@/content/facade";
import type { ClientPartyOrg } from "@/components/portal/mandats/ClientPartyPicker";

type SectorOption = { id: string; labelFr: string };

export function B2bCounterpartyQuickCreate({
  authorOrgId,
  sectors,
  defaultDisplayName,
  defaultSectorId,
  onCreated,
  onCancel,
}: {
  authorOrgId: string;
  sectors: SectorOption[];
  defaultDisplayName?: string;
  defaultSectorId?: string;
  onCreated: (org: ClientPartyOrg) => void;
  onCancel: () => void;
}) {
  const initialSector = defaultSectorId && sectors.some((s) => s.id === defaultSectorId)
    ? defaultSectorId
    : (sectors[0]?.id ?? "");

  const [displayName, setDisplayName] = useState(defaultDisplayName?.trim() ?? "");
  const [representativeName, setRepresentativeName] = useState("");
  const [sectorId, setSectorId] = useState(initialSector);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim() || !representativeName.trim() || !sectorId) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/portal/b2b/counterparty-orgs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: displayName.trim(),
        representativeName: representativeName.trim(),
        defaultSectorId: sectorId,
        authorOrgId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(facadePortalB2b.counterpartyCreateFailed);
      return;
    }
    const org = data.organization as {
      id: string;
      displayName: string;
      legalName: string;
    };
    onCreated({
      id: org.id,
      displayName: org.displayName,
      legalName: org.legalName ?? org.displayName,
      ownerUserId: null,
    });
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="portal-card mt-3 space-y-3 p-4">
      <p className="text-sm font-medium text-white">{facadePortalB2b.counterpartyQuickCreateTitle}</p>
      <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.counterpartyQuickCreateLead}</p>
      <label className="block text-xs text-[var(--scorp-muted)]">
        {facadePortalB2b.counterpartyCompanyLabel}
        <input
          className="scorp-field mt-1 w-full text-sm"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
        />
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        {facadePortalB2b.counterpartyRepLabel}
        <input
          className="scorp-field mt-1 w-full text-sm"
          value={representativeName}
          onChange={(e) => setRepresentativeName(e.target.value)}
          required
        />
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        {facadePortalB2b.counterpartySectorLabel}
        <select
          className="scorp-field mt-1 w-full text-sm"
          value={sectorId}
          onChange={(e) => setSectorId(e.target.value)}
        >
          {sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.labelFr}
            </option>
          ))}
        </select>
      </label>
      {error ? <p className="text-xs text-red-300">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="scorp-btn-primary text-sm" disabled={busy}>
          {busy ? "…" : facadePortalB2b.counterpartyQuickCreateSubmit}
        </button>
        <button type="button" className="scorp-btn-secondary text-sm" onClick={onCancel} disabled={busy}>
          {facadePortalB2b.wizardBack}
        </button>
      </div>
    </form>
  );
}