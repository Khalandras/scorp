"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import { LegalActFormSection } from "@/components/portal/legal-acts/LegalActFormSection";

type Meta = {
  clientContributeCatalogEnabled: boolean;
  clientInviteExpiresAt: string | null;
  clientInviteLastAt: string | null;
  clientContributeClosedAt: string | null;
  clientInviteActive: boolean;
  clientInviteUrl: string | null;
  clientContributeWarningJpegOpen: boolean;
};

export function LegalActStaffClientContributePanel({
  actId,
  templateKey,
  onClientSaved,
}: {
  actId: string;
  templateKey: string;
  sheetPageCount?: number;
  onClientSaved?: () => void;
}) {
  const toast = useScorpToast();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/legal-acts/${actId}/client-invite`);
    if (res.ok) setMeta((await res.json()) as Meta);
  }, [actId]);

  useEffect(() => {
    void load();
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  const lastAtRef = useRef<string | null>(null);
  useEffect(() => {
    const ts = meta?.clientInviteLastAt ?? null;
    if (ts && ts !== lastAtRef.current) {
      lastAtRef.current = ts;
      if (lastAtRef.current) onClientSaved?.();
    }
  }, [meta?.clientInviteLastAt, onClientSaved]);

  if (!meta?.clientContributeCatalogEnabled) {
    return (
      <p className="text-xs text-[var(--scorp-muted)]">
        Lien client non disponible pour ce modèle d&apos;acte.
      </p>
    );
  }

  async function createLink() {
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}/client-invite`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Impossible de générer le lien.");
      return;
    }
    const data = (await res.json()) as Meta & { inviteUrl: string };
    setMeta(data);
    if (data.inviteUrl) {
      await navigator.clipboard.writeText(data.inviteUrl);
      toast.success("Lien copié dans le presse-papiers.");
    }
  }

  async function revokeLink() {
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}/client-invite`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Révocation impossible.");
      return;
    }
    setMeta((await res.json()) as Meta);
    toast.success("Lien révoqué.");
  }

  async function closeContribute() {
    if (!window.confirm("Fermer définitivement la contribution client sur cet acte ?")) return;
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}/close-client-contribute`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Fermeture impossible.");
      return;
    }
    const data = (await res.json()) as Meta;
    setMeta(data);
    toast.success("Contribution client fermée.");
  }

  const lastAt = meta.clientInviteLastAt
    ? new Date(meta.clientInviteLastAt).toLocaleString("fr-FR")
    : null;

  return (
    <LegalActFormSection title="Contribution client">
      {meta.clientContributeClosedAt ? (
        <p className="text-xs text-[var(--scorp-muted)]">Contribution client fermée par le cabinet.</p>
      ) : (
        <>
          <p className="text-xs text-[var(--scorp-muted)]">
            Envoyez un lien sécurisé pour que votre client complète les faits. Vous gardez la main sur le visa et la
            publication.
          </p>
          {meta.clientContributeWarningJpegOpen ? (
            <p className="text-xs text-amber-400">
              Un JPEG a déjà été généré mais le lien client est encore actif. Pensez à le fermer après relecture.
            </p>
          ) : null}
          {lastAt ? (
            <p className="text-xs text-[var(--scorp-gold)]">Dernière sauvegarde client : {lastAt}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="scorp-btn-secondary text-xs"
              disabled={busy || Boolean(meta.clientContributeClosedAt)}
              onClick={() => void createLink()}
            >
              {meta.clientInviteActive ? "Régénérer et copier le lien" : "Générer le lien client"}
            </button>
            {meta.clientInviteActive && meta.clientInviteUrl ? (
              <button
                type="button"
                className="text-xs scorp-link"
                disabled={busy}
                onClick={async () => {
                  await navigator.clipboard.writeText(meta.clientInviteUrl!);
                  toast.success("Lien copié.");
                }}
              >
                Copier le lien
              </button>
            ) : null}
            {meta.clientInviteActive ? (
              <button type="button" className="text-xs scorp-link" disabled={busy} onClick={() => void revokeLink()}>
                Révoquer le lien
              </button>
            ) : null}
            <button
              type="button"
              className="text-xs text-red-400 underline"
              disabled={busy}
              onClick={() => void closeContribute()}
            >
              Fermer la contribution client
            </button>
          </div>
          {meta.clientInviteExpiresAt && meta.clientInviteActive ? (
            <p className="text-[10px] text-[var(--scorp-muted)]">
              Expire le {new Date(meta.clientInviteExpiresAt).toLocaleDateString("fr-FR")} · modèle {templateKey}
            </p>
          ) : null}
        </>
      )}
    </LegalActFormSection>
  );
}