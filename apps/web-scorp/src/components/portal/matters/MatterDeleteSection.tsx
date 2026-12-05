"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteMatter } from "@/app/actions";
import { ConfirmDestructiveAction } from "@/components/portal/ConfirmDestructiveAction";

export function MatterDeleteSection({
  matterId,
  title,
  summary,
}: {
  matterId: string;
  title: string;
  summary?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setBusy(true);
    setError(null);
    const result = await deleteMatter(matterId, title);
    setBusy(false);
    if (!result.ok) {
      setError(result.error === "confirm_mismatch" ? "Titre incorrect" : "Suppression refusée");
      return;
    }
    router.push("/portal/matters");
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {summary ? <p className="text-xs text-[var(--scorp-muted)]">{summary}</p> : null}
      <ConfirmDestructiveAction
        title="Supprimer ce dossier"
        description="Événements, PV, commis et pièces liées seront effacés. Les conventions rattachées restent sans dossier."
        confirmLabel={title}
        buttonLabel="Supprimer le dossier"
        busy={busy}
        onConfirm={onDelete}
      />
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
    </div>
  );
}