"use client";

import { useState } from "react";
import { PortalExportOverlay } from "@/components/motion/PortalExportOverlay";

type BatchResult = {
  total: number;
  ok: number;
  failed: number;
  skippedRaster: number;
  errors: { id: string; employeeDisplayName: string | null; message: string }[];
};

export function ContractsRegenAllDeliverables() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BatchResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function runBatch(dryRun: boolean) {
    const label = dryRun ? "compter les contrats FINAL" : "régénérer tous les livrables FINAL";
    if (!dryRun && !window.confirm(`Confirmer : ${label} ? Cela peut prendre plusieurs minutes.`)) {
      return;
    }
    setBusy(true);
    setMessage(null);
    setResult(null);
    try {
      const res = await fetch("/api/portal/contracts/regen-deliverables/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun, limit: dryRun ? undefined : 200 }),
      });
      const data = (await res.json().catch(() => ({}))) as BatchResult & { error?: string };
      if (!res.ok && !data.total && data.error) {
        setMessage(data.error === "forbidden" ? "Réservé au staff cabinet." : "Échec de la requête.");
        return;
      }
      setResult(data);
      if (dryRun) {
        setMessage(`${data.total} contrat(s) FINAL éligibles.`);
      } else {
        setMessage(`${data.ok} ok, ${data.failed} échec(s).`);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="portal-card relative p-4 space-y-3">
      <PortalExportOverlay
        open={busy}
        label="Régénération batch des CDI FINAL"
        subtitle="Chaque contrat peut prendre 15 à 45 secondes. Ne fermez pas la page."
        fullViewport
      />
      <p className="text-sm text-white">Livrables (staff)</p>
      <p className="text-xs text-[var(--scorp-muted)]">
        Régénère les images JPEG pour tous les contrats finalisés, utile après une mise à jour du modèle visuel.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          className="text-xs rounded border border-white/20 px-3 py-1.5 text-white hover:bg-white/5 disabled:opacity-50"
          onClick={() => void runBatch(true)}
        >
          Compter FINAL
        </button>
        <button
          type="button"
          disabled={busy}
          className="text-xs rounded border border-[var(--scorp-gold)]/40 px-3 py-1.5 text-white hover:bg-white/5 disabled:opacity-50"
          onClick={() => void runBatch(false)}
        >
          Régénérer tout
        </button>
      </div>
      {message && <p className="text-xs text-[var(--scorp-muted)]">{message}</p>}
      {result && result.errors.length > 0 && (
        <ul className="text-xs text-red-300/90 space-y-1 max-h-40 overflow-y-auto">
          {result.errors.slice(0, 20).map((e) => (
            <li key={e.id}>
              {e.employeeDisplayName ?? e.id} : {e.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}