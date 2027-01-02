"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import { LegalActFormSection } from "@/components/portal/legal-acts/LegalActFormSection";
import { PORTAL_ALERTS_REFRESH_EVENT } from "@/lib/portal/portal-nav-badges";

export function ClientActReviewPanel({ actId, canReturn }: { actId: string; canReturn: boolean }) {
  const toast = useScorpToast();
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function returnToClient() {
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}/return-to-client`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error("Renvoi impossible.");
      return;
    }
    toast.success("Acte renvoyé au client.");
    window.dispatchEvent(new Event(PORTAL_ALERTS_REFRESH_EVENT));
    router.push("/portal/tools/legal-acts");
  }

  return (
    <LegalActFormSection title="Acte préparé par un client">
      <p className="text-xs text-[var(--scorp-muted)]">
        {canReturn
          ? "Relisez et complétez, puis générez le document : la publication vaut validation, avec votre signature."
          : "Acte validé. Le client peut consulter le document publié."}
      </p>
      {canReturn ? (
        <>
          <label className="block text-sm">
            <span className="text-[var(--scorp-muted)]">Motif du renvoi, visible par le client</span>
            <textarea
              className="mt-1 w-full text-sm"
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="scorp-btn-secondary text-xs"
            disabled={busy || !note.trim()}
            onClick={() => void returnToClient()}
          >
            Renvoyer au client
          </button>
        </>
      ) : null}
    </LegalActFormSection>
  );
}
