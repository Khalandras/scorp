"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import { facadePortalLegalActs } from "@/content/facade";
import type { LegalActPhase } from "@/lib/legal-acts/legal-act-registry";

type ActRow = {
  id: string;
  templateKey: string;
  status: string;
  title: string;
  recipientLabel: string | null;
  matterId: string | null;
  sheetPageCount: number;
  updatedAt: string;
  matter?: { number: string; title: string } | null;
  clientRecord?: { displayName: string } | null;
};

type TemplateCard = {
  id: string;
  title: string;
  summary: string;
  articleBadges: string[];
  phase: LegalActPhase;
};

type TabId = "all" | "review" | "draft" | "final" | "unassigned" | "linked";

const TABS: { id: TabId; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "review", label: "À valider (clients)" },
  { id: "draft", label: "Brouillons" },
  { id: "final", label: "Finalisés" },
  { id: "unassigned", label: "Hors dossier" },
  { id: "linked", label: "Liés affaire" },
];

function isFinalized(a: ActRow): boolean {
  return a.status === "FINAL" || a.sheetPageCount > 0;
}

export function LegalActsHubClient({
  featured,
  phaseLabels,
  templatesByPhase,
}: {
  featured: TemplateCard[];
  phaseLabels: Record<string, string>;
  templatesByPhase: Record<string, TemplateCard[]>;
}) {
  const toast = useScorpToast();
  const router = useRouter();
  const sp = useSearchParams();
  const reviewAsked = sp.get("status") === "review";
  const listRef = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<TabId>(reviewAsked ? "review" : "all");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [acts, setActs] = useState<ActRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (sp.get("error") === "create_failed") {
      toast.error("Création de l'acte impossible.");
      router.replace("/portal/tools/legal-acts");
    }
  }, [sp, toast, router]);

  // Arrivée depuis une alerte : ouvrir directement la liste à valider.
  const [lastAsked, setLastAsked] = useState(reviewAsked);
  if (reviewAsked !== lastAsked) {
    setLastAsked(reviewAsked);
    if (reviewAsked) setTab("review");
  }
  useEffect(() => {
    if (reviewAsked) listRef.current?.scrollIntoView({ block: "start" });
  }, [reviewAsked]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const fetchActs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (debouncedQ) params.set("q", debouncedQ);
    if (tab === "review") params.set("status", "review");
    if (tab === "draft") params.set("status", "draft");
    if (tab === "final") params.set("status", "final");
    if (tab === "unassigned") params.set("unassigned", "true");
    if (tab === "linked") params.set("linkedMatter", "true");
    const res = await fetch(`/api/portal/legal-acts?${params.toString()}`);
    setLoading(false);
    if (!res.ok) return;
    const data = (await res.json()) as { acts: ActRow[] };
    setActs(data.acts ?? []);
  }, [tab, debouncedQ]);

  useEffect(() => {
    void fetchActs();
  }, [fetchActs]);

  async function duplicate(actId: string) {
    const res = await fetch("/api/portal/legal-acts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ copyFromActId: actId }),
    });
    if (!res.ok) {
      toast.error("Duplication impossible.");
      return;
    }
    const data = (await res.json()) as { act: { id: string } };
    router.push(`/portal/tools/legal-acts/${data.act.id}`);
  }

  async function remove(actId: string, title: string) {
    if (!window.confirm(`Supprimer le brouillon « ${title} » ?`)) return;
    const res = await fetch(`/api/portal/legal-acts/${actId}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Suppression impossible.");
      return;
    }
    toast.success("Acte supprimé.");
    void fetchActs();
  }

  const phases = Object.keys(templatesByPhase);

  return (
    <div className="space-y-4">
      <section>
        <h2 className="text-lg text-[var(--scorp-gold)]">{facadePortalLegalActs.featuredTitle}</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((t) => (
            <TemplateCardItem key={t.id} template={t} />
          ))}
        </ul>
      </section>

      <WorkflowSections phaseLabels={phaseLabels} templatesByPhase={templatesByPhase} phases={phases} />

      <section ref={listRef} className="portal-card space-y-4 p-4">
        <h2 className="text-lg text-[var(--scorp-gold)]">Classeur</h2>
        <p className="text-xs text-[var(--scorp-muted)]">
          Finalisé = statut FINAL ou au moins une planche JPEG générée.
        </p>
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`rounded px-3 py-1 text-xs ${tab === t.id ? "bg-[var(--scorp-gold)] text-black" : "border border-[var(--scorp-border)] text-[var(--scorp-muted)]"}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          className="w-full max-w-md text-sm"
          placeholder="Rechercher titre, destinataire, dossier, client…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {loading ? <p className="text-xs text-[var(--scorp-muted)]">Chargement…</p> : null}
        <ul className="divide-y divide-[var(--scorp-border)] text-sm">
          {acts.length === 0 && !loading ? (
            <li className="py-3 text-[var(--scorp-muted)]">Aucun acte dans ce filtre.</li>
          ) : null}
          {acts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <Link href={`/portal/tools/legal-acts/${a.id}`} className="text-white hover:underline">
                  {a.title}
                </Link>
                <p className="text-xs text-[var(--scorp-muted)]">
                  {a.templateKey} · {isFinalized(a) ? "Finalisé" : "Brouillon"}
                  {a.matter ? ` · ${a.matter.number}` : " · hors dossier"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button type="button" className="scorp-link" onClick={() => void duplicate(a.id)}>
                  Dupliquer
                </button>
                {a.sheetPageCount > 0 ? (
                  <a
                    href={`/api/portal/legal-acts/${a.id}/pages/1/jpeg`}
                    target="_blank"
                    rel="noreferrer"
                    className="scorp-link"
                  >
                    JPEG
                  </a>
                ) : null}
                {!isFinalized(a) ? (
                  <button type="button" className="text-red-400 underline" onClick={() => void remove(a.id, a.title)}>
                    Supprimer
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function WorkflowSections({
  phaseLabels,
  templatesByPhase,
  phases,
}: {
  phaseLabels: Record<string, string>;
  templatesByPhase: Record<string, TemplateCard[]>;
  phases: string[];
}) {
  return (
    <>
      {phases.map((phase) => (
        <section key={phase}>
          <h2 className="text-lg text-[var(--scorp-gold)]">{phaseLabels[phase] ?? phase}</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(templatesByPhase[phase] ?? []).map((t) => (
              <TemplateCardItem key={t.id} template={t} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function TemplateCardItem({ template: t }: { template: TemplateCard }) {
  return (
    <li>
      <Link
        href={`/portal/tools/legal-acts/new?templateKey=${encodeURIComponent(t.id)}`}
        className="block rounded border border-[var(--scorp-border)] p-3 text-sm hover:border-[var(--scorp-gold)]"
      >
        <span className="text-white">{t.title}</span>
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">{t.summary}</p>
        {t.articleBadges.length > 0 ? (
          <p className="mt-2 flex flex-wrap gap-1">
            {t.articleBadges.map((b) => (
              <span
                key={b}
                className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-[var(--scorp-gold)]"
              >
                {b}
              </span>
            ))}
          </p>
        ) : null}
      </Link>
    </li>
  );
}
