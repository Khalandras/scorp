"use client";

import { useState } from "react";
import { addCalendarDaysIso } from "@/lib/commis/commis-week";
import Link from "next/link";
import { usePortalExportOverlay } from "@/components/motion/PortalMotionPrimitives";

type Props = {
  weekStart: string;
};

export function CommisBordereauActions({ weekStart }: Props) {
  const overlay = usePortalExportOverlay();
  const [busy, setBusy] = useState(false);
  const prev = addCalendarDaysIso(weekStart, -7);
  const next = addCalendarDaysIso(weekStart, 7);

  async function runJpeg() {
    setBusy(true);
    overlay.show("Génération du bordereau JPEG…");
    try {
      const res = await fetch(`/api/portal/tools/commis-bordereau/export?format=jpeg`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart, anonymized: true }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { jpegUrl: string };
      window.open(data.jpegUrl, "_blank");
    } finally {
      setBusy(false);
      overlay.hide();
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <Link href={`/portal/tools/commis-bordereau?week=${prev}`} className="scorp-link">
        ← Semaine précédente
      </Link>
      <Link href={`/portal/tools/commis-bordereau?week=${next}`} className="scorp-link">
        Semaine suivante →
      </Link>
      <button
        type="button"
        className="scorp-btn-primary px-3 py-1.5 text-xs"
        disabled={busy}
        onClick={() => void runJpeg()}
      >
        {busy ? "JPEG…" : "Générer JPEG"}
      </button>
    </div>
  );
}