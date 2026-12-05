"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDestructiveAction } from "@/components/portal/ConfirmDestructiveAction";

export function ContractDeletePanel({
  contractId,
  confirmLabel,
  redirectHref,
}: {
  contractId: string;
  confirmLabel: string;
  redirectHref: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/portal/contracts/${contractId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: confirmLabel }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error === "confirm_mismatch" ? "Confirmation incorrecte" : "Suppression refusée");
      return;
    }
    router.push(redirectHref);
    router.refresh();
  }

  return (
    <div>
      <ConfirmDestructiveAction
        title="Supprimer ce contrat"
        description="Le contrat et ses livrables (PDF, vignettes) seront effacés définitivement. Irréversible."
        confirmLabel={confirmLabel}
        buttonLabel="Supprimer le contrat"
        busy={busy}
        onConfirm={onDelete}
      />
      {error ? <p className="text-sm text-red-300 mt-2">{error}</p> : null}
    </div>
  );
}