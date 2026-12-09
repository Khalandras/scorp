"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDestructiveAction } from "@/components/portal/ConfirmDestructiveAction";

export function EngagementDeletePanel({
  engagementId,
  confirmLabel,
  redirectHref,
}: {
  engagementId: string;
  confirmLabel: string;
  redirectHref: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/portal/engagements/${engagementId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: confirmLabel }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Suppression refusée ou confirmation incorrecte");
      return;
    }
    router.push(redirectHref);
    router.refresh();
  }

  return (
    <div className="mt-8">
      <ConfirmDestructiveAction
        title="Supprimer cette convention"
        description="La convention et l'historique des révisions officielles seront effacés. Irréversible."
        confirmLabel={confirmLabel}
        buttonLabel="Supprimer la convention"
        busy={busy}
        onConfirm={onDelete}
      />
      {error ? <p className="text-sm text-red-300 mt-2">{error}</p> : null}
    </div>
  );
}