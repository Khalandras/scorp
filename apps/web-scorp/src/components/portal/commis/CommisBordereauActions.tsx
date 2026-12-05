"use client";

import { useState } from "react";
import { addCalendarDaysIso } from "@/lib/commis/commis-week";
import Link from "next/link";

type Props = {
  weekStart: string;
};

export function CommisBordereauActions({ weekStart }: Props) {
  const [busy, setBusy] = useState<"pdf" | "html" | null>(null);
  const prev = addCalendarDaysIso(weekStart, -7);
  const next = addCalendarDaysIso(weekStart, 7);

  async function download(format: "pdf" | "html") {
    setBusy(format);
    try {
      const res = await fetch(`/api/portal/tools/commis-bordereau/pdf?format=${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart }),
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
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bordereau-commis-${weekStart}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(null);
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
        onClick={() => download("pdf")}
      >
        {busy === "pdf" ? "PDF…" : "Télécharger PDF"}
      </button>
      <button
        type="button"
        className="rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-white"
        disabled={busy !== null}
        onClick={() => download("html")}
      >
        {busy === "html" ? "Aperçu…" : "Aperçu HTML"}
      </button>
    </div>
  );
}