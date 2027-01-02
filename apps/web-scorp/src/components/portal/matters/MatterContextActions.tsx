"use client";

import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import { pushPortalRecent } from "@/lib/portal/recents";
import { useEffect } from "react";

export function MatterContextActions({
  matterId,
  number,
  title,
}: {
  matterId: string;
  number: string;
  title: string;
}) {
  const toast = useScorpToast();

  useEffect(() => {
    pushPortalRecent({ href: `/portal/matters/${matterId}`, label: number });
  }, [matterId, number]);

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
        onClick={async () => {
          await navigator.clipboard.writeText(number);
          toast.success("Référence copiée");
        }}
      >
        Copier la référence
      </button>
      <a
        href={`?peek=matter:${matterId}`}
        className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
      >
        Lien d&apos;aperçu
      </a>
      <a
        href={`/portal/matters/${matterId}/briefing`}
        className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
      >
        Briefing
      </a>
      <span className="text-xs text-[var(--scorp-muted)]">{title}</span>
    </div>
  );
}