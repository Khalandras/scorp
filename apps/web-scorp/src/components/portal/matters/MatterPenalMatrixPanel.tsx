"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MatterChargeCompareBar } from "@/components/portal/matters/MatterChargeCompareBar";
import { SentenceInfractionSearch } from "@/components/portal/sentence/SentenceInfractionSearch";
import { usePortalExportOverlay } from "@/components/motion/PortalMotionPrimitives";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import type { MatterChargeScenarios } from "@/lib/matters/matter-charge-scenarios";
import type { MatterChargeStrategy } from "@khalandras/db-scorp";

type ChargeRow = {
  id: string;
  label: string;
  infractionCode: string | null;
  prosecutionStatus: string;
  strategy: MatterChargeStrategy;
  retained: boolean;
};

export function MatterPenalMatrixPanel({
  matterId,
  legalCorpusKey,
}: {
  matterId: string;
  legalCorpusKey: string;
}) {
  const overlay = usePortalExportOverlay();
  const toast = useScorpToast();
  const [charges, setCharges] = useState<ChargeRow[]>([]);
  const [scenarios, setScenarios] = useState<MatterChargeScenarios | null>(null);
  const [lastDiscordMemo, setLastDiscordMemo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/matters/${matterId}/charges`);
    if (!res.ok) return;
    const data = (await res.json()) as { charges: ChargeRow[]; scenarios: MatterChargeScenarios | null };
    setCharges(data.charges ?? []);
    setScenarios(data.scenarios ?? null);
  }, [matterId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addInfraction(infractionId: string) {
    setBusy(true);
    await fetch(`/api/portal/matters/${matterId}/charges`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ infractionId }),
    });
    setBusy(false);
    void load();
  }

  async function patch(id: string, patch: Partial<ChargeRow>) {
    await fetch(`/api/portal/matters/${matterId}/charges`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    void load();
  }

  async function importAnalysis() {
    setBusy(true);
    const res = await fetch(`/api/portal/matters/${matterId}/charges`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "import-analysis" }),
    });
    const data = (await res.json()) as { created?: number };
    setBusy(false);
    toast.success(`${data.created ?? 0} chef(s) importé(s) depuis le PV.`);
    void load();
  }

  async function exportKit() {
    overlay.show("Préparation du kit d'audience…");
    const res = await fetch(`/api/portal/matters/${matterId}/audience-kit/jpeg`, { method: "POST" });
    overlay.hide();
    if (!res.ok) {
      toast.error("Kit impossible à générer.");
      return;
    }
    const data = (await res.json()) as { jpegUrl: string; discordMemo?: string };
    setLastDiscordMemo(data.discordMemo ?? null);
    window.open(data.jpegUrl, "_blank");
    toast.success("Kit d'audience prêt.");
  }

  async function copyDiscordMemo() {
    const text = lastDiscordMemo;
    if (!text) {
      toast.error("Générez d'abord le kit JPEG.");
      return;
    }
    await navigator.clipboard.writeText(text);
    toast.success("Mémo Discord copié.");
  }

  function pushToCalculator() {
    sessionStorage.setItem(
      `matter:${matterId}:sentence-import`,
      JSON.stringify({ matterId, chargeIds: charges.map((c) => c.id) }),
    );
  }

  return (
    <div className="space-y-4">
      <MatterChargeCompareBar scenarios={scenarios} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="scorp-btn-secondary px-3 py-1.5 text-xs"
          disabled={busy}
          onClick={() => void importAnalysis()}
        >
          Importer depuis le PV
        </button>
        <button
          type="button"
          className="scorp-btn-primary px-3 py-1.5 text-xs"
          disabled={busy || charges.length === 0}
          onClick={() => void exportKit()}
        >
          Kit d&apos;audience JPEG
        </button>
        <button
          type="button"
          className="scorp-btn-ghost px-3 py-1.5 text-xs"
          disabled={!lastDiscordMemo}
          onClick={() => void copyDiscordMemo()}
        >
          Copier mémo Discord
        </button>
        <Link
          href={`/portal/matters/${matterId}?tab=sentence`}
          className="rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-white"
          onClick={pushToCalculator}
        >
          Ouvrir le calculateur
        </Link>
      </div>
      <SentenceInfractionSearch
        corpusQuery={`corpus=${encodeURIComponent(legalCorpusKey)}`}
        onPick={(id) => void addInfraction(id)}
      />
      <ul className="space-y-2">
        {charges.length === 0 ? (
          <li className="text-sm text-[var(--scorp-muted)]">Aucun chef enregistré.</li>
        ) : (
          charges.map((c) => (
            <li key={c.id} className="portal-card p-3 text-sm">
              <p className="text-white">
                {c.infractionCode ? `${c.infractionCode} · ` : ""}
                {c.label}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={
                    c.strategy === "PLEA"
                      ? "rounded bg-[var(--scorp-gold)]/20 px-2 py-0.5 text-xs text-[var(--scorp-gold)]"
                      : "rounded border border-white/15 px-2 py-0.5 text-xs"
                  }
                  onClick={() => void patch(c.id, { strategy: "PLEA" })}
                >
                  Transaction
                </button>
                <button
                  type="button"
                  className={
                    c.strategy === "TRIAL"
                      ? "rounded bg-white/15 px-2 py-0.5 text-xs text-white"
                      : "rounded border border-white/15 px-2 py-0.5 text-xs"
                  }
                  onClick={() => void patch(c.id, { strategy: "TRIAL" })}
                >
                  Procès
                </button>
                <label className="flex items-center gap-1 text-xs text-[var(--scorp-muted)]">
                  <input
                    type="checkbox"
                    checked={c.retained}
                    onChange={(e) => void patch(c.id, { retained: e.target.checked })}
                  />
                  Retenu
                </label>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}