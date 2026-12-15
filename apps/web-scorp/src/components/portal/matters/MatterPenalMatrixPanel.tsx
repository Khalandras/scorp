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
  arrested: boolean;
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

  async function exportPlea() {
    overlay.show("Préparation de l'offre de transaction…");
    const res = await fetch(`/api/portal/matters/${matterId}/plea-offer/jpeg`, { method: "POST" });
    overlay.hide();
    if (!res.ok) {
      toast.error("Export impossible.");
      return;
    }
    const data = (await res.json()) as { jpegUrl: string; printerUrl?: string; discordMemo?: string };
    setLastDiscordMemo(data.discordMemo ?? null);
    const link = data.printerUrl ?? data.jpegUrl;
    await navigator.clipboard.writeText(link);
    window.open(link, "_blank");
    toast.success("Lien imprimante copié · offre prête.");
  }

  async function exportEvidenceRoll() {
    overlay.show("Bordereau de pièces…");
    const res = await fetch(`/api/portal/matters/${matterId}/evidence-roll/jpeg`, { method: "POST" });
    overlay.hide();
    if (!res.ok) {
      toast.error("Bordereau impossible.");
      return;
    }
    const data = (await res.json()) as { jpegUrl: string; printerUrl?: string };
    const link = data.printerUrl ?? data.jpegUrl;
    await navigator.clipboard.writeText(link);
    window.open(link, "_blank");
    toast.success("Lien imprimante copié.");
  }

  async function exportSummons() {
    const recipientName = window.prompt("Destinataire");
    if (!recipientName) return;
    const subject = window.prompt("Objet de la mise en demeure") ?? "Mise en demeure";
    overlay.show("Sommation officielle…");
    const res = await fetch(`/api/portal/matters/${matterId}/summons/jpeg`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipientName,
        subject,
        deadlineDays: 8,
        consequences: "Poursuites et diligences complémentaires du cabinet.",
      }),
    });
    overlay.hide();
    if (!res.ok) {
      toast.error("Sommation impossible.");
      return;
    }
    const data = (await res.json()) as { jpegUrl: string; printerUrl?: string; discordMemo?: string };
    setLastDiscordMemo(data.discordMemo ?? null);
    const link = data.printerUrl ?? data.jpegUrl;
    await navigator.clipboard.writeText(link);
    window.open(link, "_blank");
    toast.success("Lien imprimante copié.");
  }

  async function exportKit() {
    overlay.show("Préparation du kit d'audience…");
    const res = await fetch(`/api/portal/matters/${matterId}/audience-kit/jpeg`, { method: "POST" });
    overlay.hide();
    if (!res.ok) {
      toast.error("Kit impossible à générer.");
      return;
    }
    const data = (await res.json()) as { jpegUrl: string; printerUrl?: string; discordMemo?: string };
    setLastDiscordMemo(data.discordMemo ?? null);
    const link = data.printerUrl ?? data.jpegUrl;
    await navigator.clipboard.writeText(link);
    window.open(link, "_blank");
    toast.success("Lien imprimante copié · kit prêt.");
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
          className="scorp-btn-secondary min-h-[38px] px-3 py-1.5 text-xs"
          disabled={busy}
          onClick={() => void importAnalysis()}
        >
          Importer depuis le PV
        </button>
        <button
          type="button"
          className="scorp-btn-primary min-h-[38px] px-3 py-1.5 text-xs"
          disabled={busy || charges.length === 0}
          onClick={() => void exportKit()}
        >
          Kit d&apos;audience JPEG
        </button>
        <button type="button" className="scorp-btn-secondary min-h-[38px] px-3 py-1.5 text-xs" disabled={busy} onClick={() => void exportPlea()}>
          Offre de transaction JPEG
        </button>
        <button type="button" className="scorp-btn-ghost min-h-[38px] px-3 py-1.5 text-xs" disabled={busy} onClick={() => void exportSummons()}>
          Sommation JPEG
        </button>
        <button type="button" className="scorp-btn-ghost min-h-[38px] px-3 py-1.5 text-xs" disabled={busy} onClick={() => void exportEvidenceRoll()}>
          Bordereau pièces
        </button>
        <button
          type="button"
          className="scorp-btn-ghost min-h-[38px] px-3 py-1.5 text-xs"
          disabled={!lastDiscordMemo}
          onClick={() => void copyDiscordMemo()}
        >
          Copier mémo Discord
        </button>
        <Link
          href={`/portal/matters/${matterId}?tab=sentence`}
          className="min-h-[38px] rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-white"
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
              <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex flex-col gap-1 text-[var(--scorp-muted)]">
                  Arrestation
                  <input
                    type="checkbox"
                    checked={c.arrested}
                    onChange={(e) => void patch(c.id, { arrested: e.target.checked })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-[var(--scorp-muted)]">
                  Accusation DOJ
                  <select
                    className="scorp-field"
                    value={c.prosecutionStatus}
                    onChange={(e) => void patch(c.id, { prosecutionStatus: e.target.value })}
                  >
                    <option value="ARRESTED">Arrestation</option>
                    <option value="CHARGED_DOJ">Accusation DOJ</option>
                    <option value="MAINTAINED">Maintenu</option>
                    <option value="REQUALIFIED">Requalifié</option>
                    <option value="DROPPED">Abandonné</option>
                  </select>
                </label>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    className={
                      c.strategy === "PLEA"
                        ? "rounded bg-[var(--scorp-gold)]/20 px-2 py-0.5 text-[var(--scorp-gold)]"
                        : "rounded border border-white/15 px-2 py-0.5"
                    }
                    onClick={() => void patch(c.id, { strategy: "PLEA" })}
                  >
                    Transaction
                  </button>
                  <button
                    type="button"
                    className={
                      c.strategy === "TRIAL"
                        ? "rounded bg-white/15 px-2 py-0.5 text-white"
                        : "rounded border border-white/15 px-2 py-0.5"
                    }
                    onClick={() => void patch(c.id, { strategy: "TRIAL" })}
                  >
                    Procès
                  </button>
                </div>
                <label className="flex items-center gap-1 text-[var(--scorp-muted)]">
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