"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDestructiveAction } from "@/components/portal/ConfirmDestructiveAction";

export function EmployerOrgDeletePanel({
  orgId,
  displayName,
}: {
  orgId: string;
  displayName: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/portal/employer-orgs/${orgId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: displayName }),
    });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      blockers?: { finalContracts: unknown[]; finalEngagements: unknown[] };
    };
    if (!res.ok) {
      if (data.error === "blocked") {
        setError("CDI ou conventions FINAL encore liés. Supprimez-les d'abord.");
      } else if (data.error === "confirm_mismatch") {
        setError("Nom d'affichage incorrect");
      } else {
        setError("Suppression refusée");
      }
      return;
    }
    router.push("/portal/tools/contracts");
    router.refresh();
  }

  return (
    <div className="mt-8 border-t border-white/10 pt-6">
      <ConfirmDestructiveAction
        title="Supprimer cette entreprise"
        description="Brouillons CDI et conventions effacés. Refus si un CDI ou une convention FINAL existe."
        confirmLabel={displayName}
        buttonLabel="Supprimer la fiche"
        busy={busy}
        onConfirm={onDelete}
      />
      {error ? <p className="text-sm text-red-300 mt-2">{error}</p> : null}
    </div>
  );
}