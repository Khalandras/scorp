"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";

export function ClientActTemplatePicker({
  templates,
}: {
  templates: { id: string; title: string; summary: string }[];
}) {
  const toast = useScorpToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function create(templateKey: string) {
    setBusy(true);
    const res = await fetch("/api/portal/client-acts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateKey }),
    });
    if (!res.ok) {
      setBusy(false);
      toast.error(
        res.status === 409 ? "Trop d'actes en cours. Supprimez un brouillon." : "Création de l'acte impossible.",
      );
      return;
    }
    const { id } = (await res.json()) as { id: string };
    router.push(`/portal/actes/${id}`);
  }

  return (
    <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((t) => (
        <li key={t.id}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void create(t.id)}
            className="block h-full w-full rounded border border-[var(--scorp-border)] p-3 text-left text-sm hover:border-[var(--scorp-gold)] disabled:opacity-60"
          >
            <span className="text-white">{t.title}</span>
            <span className="mt-1 block text-xs text-[var(--scorp-muted)]">{t.summary}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
