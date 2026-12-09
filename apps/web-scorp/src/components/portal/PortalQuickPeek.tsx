"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";

function parsePeek(raw: string | null): { type: string; id: string } | null {
  if (!raw) return null;
  const m = raw.match(/^(\w+):(.+)$/);
  if (!m) return null;
  return { type: m[1]!, id: m[2]! };
}

export function PortalQuickPeek() {
  const sp = useSearchParams();
  const router = useRouter();
  const peek = parsePeek(sp.get("peek"));

  if (!peek) return null;

  const href =
    peek.type === "matter"
      ? `/portal/matters/${peek.id}`
      : peek.type === "client"
        ? `/portal/clients/${peek.id}`
        : null;

  if (!href) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-[var(--portal-border)] bg-[var(--portal-bg)] p-5 shadow-xl"
      role="dialog"
      aria-label="Aperçu rapide"
    >
      <button
        type="button"
        className="text-xs text-[var(--scorp-muted)]"
        onClick={() => {
          const p = new URLSearchParams(sp.toString());
          p.delete("peek");
          router.replace(`?${p.toString()}`, { scroll: false });
        }}
      >
        Fermer
      </button>
      <p className="mt-4 text-sm text-white">Aperçu {peek.type}</p>
      <p className="mt-2 text-xs text-[var(--scorp-muted)]">Réf. {peek.id}</p>
      <PortalTransitionLink href={href} className="scorp-btn-primary mt-6 inline-flex px-4 py-2 text-sm">
        Ouvrir la fiche complète
      </PortalTransitionLink>
    </div>
  );
}