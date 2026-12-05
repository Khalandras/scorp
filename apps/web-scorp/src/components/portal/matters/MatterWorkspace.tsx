"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export type MatterWorkspaceTab =
  | "overview"
  | "presences"
  | "legal"
  | "reports"
  | "sentence"
  | "team"
  | "exchanges";

const TAB_LABELS: Record<MatterWorkspaceTab, string> = {
  overview: "Vue d’ensemble",
  presences: "Présences",
  legal: "Juridique",
  reports: "PV & analyses",
  sentence: "Simulation pénale",
  team: "Équipe",
  exchanges: "Échanges",
};

function tabHref(tab: MatterWorkspaceTab, searchParams: URLSearchParams): string {
  const q = new URLSearchParams(searchParams.toString());
  q.set("tab", tab);
  const s = q.toString();
  return s ? `?${s}` : `?tab=${tab}`;
}

export function MatterWorkspace({
  staff,
  showCommisPresencesTab,
  banner,
  overview,
  presences,
  legal,
  reports,
  sentence,
  team,
  exchanges,
}: {
  staff: boolean;
  showCommisPresencesTab?: boolean;
  banner: ReactNode;
  overview: ReactNode;
  presences?: ReactNode;
  legal: ReactNode;
  reports: ReactNode;
  sentence: ReactNode;
  team: ReactNode | null;
  exchanges: ReactNode;
}) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("tab");

  const allowed: MatterWorkspaceTab[] = staff
    ? [
        "overview",
        ...(showCommisPresencesTab ? (["presences"] as const) : []),
        "legal",
        "reports",
        "sentence",
        "team",
        "exchanges",
      ]
    : ["overview", "legal", "exchanges"];

  const tab: MatterWorkspaceTab = allowed.includes(raw as MatterWorkspaceTab)
    ? (raw as MatterWorkspaceTab)
    : "overview";

  const panels: Partial<Record<MatterWorkspaceTab, ReactNode>> = {
    overview,
    presences,
    legal,
    reports,
    sentence,
    team,
    exchanges,
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="portal-matter-banner-sticky z-20 pb-4">{banner}</div>
      <nav
        className="font-portal-mono flex flex-wrap gap-2 border-b border-[var(--portal-border)] pb-3 text-xs"
        aria-label="Sections du dossier"
      >
        {allowed.map((id) => {
          const active = tab === id;
          return (
            <Link
              key={id}
              href={tabHref(id, searchParams)}
              className={
                active
                  ? "rounded border border-[var(--scorp-gold)] bg-[color-mix(in_srgb,var(--scorp-gold)_10%,transparent)] px-3 py-1.5 text-[var(--scorp-gold)]"
                  : "rounded border border-transparent px-3 py-1.5 text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
              }
            >
              {TAB_LABELS[id]}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6">{panels[tab]}</div>
      <Link href="/portal/matters" className="mt-8 inline-block text-sm scorp-link">
        Retour aux dossiers
      </Link>
    </div>
  );
}