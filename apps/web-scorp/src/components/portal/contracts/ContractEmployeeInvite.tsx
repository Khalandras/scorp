"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ContractEmployeeInvite({
  contractId,
  initialInviteUrl,
  initialExpiresAt,
  initialSubmittedAt,
}: {
  contractId: string;
  initialInviteUrl: string | null;
  initialExpiresAt: string | null;
  initialSubmittedAt: string | null;
}) {
  const router = useRouter();
  const [inviteUrl, setInviteUrl] = useState(initialInviteUrl);
  const [expiresAt, setExpiresAt] = useState(initialExpiresAt);
  const [submittedAt, setSubmittedAt] = useState(initialSubmittedAt);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function generate() {
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/portal/contracts/${contractId}/employee-invite`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      setMessage("Impossible de générer le lien.");
      return;
    }
    const data = await res.json();
    setInviteUrl(data.inviteUrl);
    setExpiresAt(data.expiresAt);
    setSubmittedAt(data.submittedAt);
    router.refresh();
  }

  async function revoke() {
    setBusy(true);
    await fetch(`/api/portal/contracts/${contractId}/employee-invite`, { method: "DELETE" });
    setBusy(false);
    setInviteUrl(null);
    setExpiresAt(null);
    router.refresh();
  }

  return (
    <div className="rounded border border-white/10 p-4 space-y-2">
      <h3 className="text-sm font-medium text-white">Inviter le salarié (brouillon)</h3>
      <p className="text-xs text-[var(--scorp-muted)]">
        Lien magique : le salarié complète civilité, nom et coordonnées sans compte portail.
      </p>
      {submittedAt && (
        <p className="text-xs text-emerald-200/90">
          Formulaire reçu le {new Date(submittedAt).toLocaleString("fr-FR")}.
        </p>
      )}
      {inviteUrl ? (
        <>
          <a className="scorp-link text-xs break-all" href={inviteUrl} target="_blank" rel="noreferrer">
            {inviteUrl}
          </a>
          {expiresAt && (
            <p className="text-xs text-[var(--scorp-muted)]">
              Expire le {new Date(expiresAt).toLocaleString("fr-FR")}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="text-xs rounded border border-white/20 px-3 py-1 text-white"
              disabled={busy}
              onClick={() => void navigator.clipboard.writeText(inviteUrl).then(() => setMessage("Lien copié."))}
            >
              Copier le lien
            </button>
            <button
              type="button"
              className="text-xs rounded border border-white/20 px-3 py-1 text-white"
              disabled={busy}
              onClick={() => void generate()}
            >
              Régénérer
            </button>
            <button
              type="button"
              className="text-xs rounded border border-red-400/40 px-3 py-1 text-red-200"
              disabled={busy}
              onClick={() => void revoke()}
            >
              Révoquer
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="rounded border border-[var(--scorp-gold)]/40 px-3 py-1 text-xs text-white"
          disabled={busy}
          onClick={() => void generate()}
        >
          {busy ? "…" : "Créer le lien"}
        </button>
      )}
      {message && <p className="text-xs text-[var(--scorp-muted)]">{message}</p>}
    </div>
  );
}