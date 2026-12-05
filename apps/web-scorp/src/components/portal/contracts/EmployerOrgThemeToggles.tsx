"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OrgThemeOverride } from "@/lib/contracts/contract-theme";

export function EmployerOrgThemeToggles({
  orgId,
  initialOverride,
}: {
  orgId: string;
  initialOverride: OrgThemeOverride | Record<string, unknown> | null;
}) {
  const router = useRouter();
  const ov = initialOverride as OrgThemeOverride | null;
  const [hideHud, setHideHud] = useState(Boolean(ov?.hideCabinetHud));
  const [sealText, setSealText] = useState(ov?.brand?.sealText ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    const contractThemeJson: OrgThemeOverride = {};
    if (hideHud) contractThemeJson.hideCabinetHud = true;
    if (sealText.trim()) {
      contractThemeJson.brand = { sealText: sealText.trim() };
    }
    const res = await fetch(`/api/portal/employer-orgs/${orgId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contractThemeJson: Object.keys(contractThemeJson).length ? contractThemeJson : {},
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Enregistrement refusé.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3 text-xs space-y-2 border-t border-white/10 pt-3">
      <p className="text-[var(--scorp-muted)]">Options livrables CDI (staff)</p>
      <label className="flex items-center gap-2 text-white/90">
        <input type="checkbox" checked={hideHud} onChange={(e) => setHideHud(e.target.checked)} />
        Masquer le bandeau cabinet sur les contrats de cette structure
      </label>
      <label className="block text-white/90">
        Sous-titre sceau / pied (optionnel)
        <input
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-2 py-1"
          value={sealText}
          onChange={(e) => setSealText(e.target.value)}
          placeholder="Ligne courte sous le tampon"
        />
      </label>
      <button
        type="button"
        disabled={busy}
        className="rounded border border-white/15 px-2 py-1 text-white"
        onClick={() => void save()}
      >
        Enregistrer le thème
      </button>
      {error && <p className="text-red-300">{error}</p>}
    </div>
  );
}