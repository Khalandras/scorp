"use client";

import { useState } from "react";

export function B2bInvitePanel({
  agreementId,
  authorOrgId,
  counterpartyOrgId,
  status,
}: {
  agreementId: string;
  authorOrgId: string;
  counterpartyOrgId: string;
  status: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(counterpartyOrgId);

  if (status !== "DRAFT" && status !== "PENDING_COUNTERPARTY") return null;

  async function generate() {
    setBusy(true);
    const res = await fetch(`/api/portal/b2b/agreements/${agreementId}/invites`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetOrgId: target }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok) setUrl(data.url as string);
  }

  return (
    <section className="portal-card space-y-3 p-4">
      <p className="text-sm text-white">Invitation dirigeant</p>
      <p className="text-xs text-[var(--scorp-muted)]">
        Lien à transmettre hors site pour création de compte et rattachement.
      </p>
      <label className="text-xs text-[var(--scorp-muted)]">
        Structure cible
        <select className="scorp-field mt-1 text-sm" value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value={counterpartyOrgId}>Contrepartie (B)</option>
          <option value={authorOrgId}>Rédacteur (A)</option>
        </select>
      </label>
      <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => void generate()}>
        Générer le lien
      </button>
      {url ? (
        <p className="break-all rounded bg-black/30 p-2 font-mono text-xs text-[var(--scorp-gold)]">{url}</p>
      ) : null}
    </section>
  );
}