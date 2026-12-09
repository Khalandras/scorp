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
  const [busy, setBusy] = useState<"jpeg" | "html" | null>(null);
  const prev = addCalendarDaysIso(weekStart, -7);
  const next = addCalendarDaysIso(weekStart, 7);

  async function run(format: "jpeg" | "html") {
    setBusy(format);
    if (format === "jpeg") overlay.show("Génération du bordereau JPEG…");
    try {
      const endpoint =
        format === "jpeg"
          ? `/api/portal/tools/commis-bordereau/export?format=jpeg`
          : `/api/portal/tools/commis-bordereau/pdf?format=html`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart, anonymized: true }),
      });
      if (!res.ok) return;
      if (format === "html") {
        const html = await res.text();
        const w = window.open("", "_blank");
        if (w) {
          w.document.write(html);
          w.document.close();
        }
        return;
      }
      const data = (await res.json()) as { jpegUrl: string };
      window.open(data.jpegUrl, "_blank");
    } finally {
      setBusy(null);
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
        disabled={busy !== null}
        onClick={() => void run("jpeg")}
      >
        {busy === "jpeg" ? "JPEG…" : "Générer JPEG"}
      </button>
      <button
        type="button"
        className="rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-white"
        disabled={busy !== null}
        onClick={() => void run("html")}
      >
        {busy === "html" ? "Aperçu…" : "Aperçu HTML"}
      </button>
    </div>
  );
}