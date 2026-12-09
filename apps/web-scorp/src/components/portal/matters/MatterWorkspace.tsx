"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export type MatterWorkspaceTab =
  | "overview"
  | "presences"
  | "penal"
  | "legal"
  | "reports"
  | "sentence"
  | "team"
  | "exchanges";

const TAB_LABELS: Record<MatterWorkspaceTab, string> = {
  overview: "Vue d’ensemble",
  presences: "Présences",
  penal: "Qualification pénale",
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
  matterId,
  staff,
  showCommisPresencesTab,
  waitingReplyCount = 0,
  banner,
  overview,
  presences,
  penal,
  legal,
  reports,
  sentence,
  team,
  exchanges,
}: {
  matterId: string;
  staff: boolean;
  showCommisPresencesTab?: boolean;
  waitingReplyCount?: number;
  banner: ReactNode;
  overview: ReactNode;
  presences?: ReactNode;
  penal?: ReactNode;
  legal: ReactNode;
  reports: ReactNode;
  sentence: ReactNode;
  team: ReactNode | null;
  exchanges: ReactNode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get("tab");

  const allowed: MatterWorkspaceTab[] = staff
    ? [
        "overview",
        ...(showCommisPresencesTab ? (["presences"] as const) : []),
        "penal",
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
    penal,
    legal,
    reports,
    sentence,
    team,
    exchanges,
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-5">
      <div className="portal-matter-banner-sticky z-20 pb-4">{banner}</div>
      <nav
        className="font-portal-mono flex flex-wrap gap-2 border-b border-[var(--portal-border)] pb-3 text-xs"
        aria-label="Sections du dossier"
      >
        {allowed.map((id) => {
          const active = tab === id;
          const href = `/portal/matters/${matterId}${tabHref(id, searchParams)}`;
          const showExchangeBadge = id === "exchanges" && waitingReplyCount > 0;
          return (
            <Link
              key={id}
              href={href}
              onMouseEnter={() => router.prefetch(href)}
              onFocus={() => router.prefetch(href)}
              className={
                active
                  ? "inline-flex items-center gap-1.5 rounded border border-[var(--scorp-gold)] bg-[color-mix(in_srgb,var(--scorp-gold)_10%,transparent)] px-3 py-1.5 text-[var(--scorp-gold)]"
                  : "inline-flex items-center gap-1.5 rounded border border-transparent px-3 py-1.5 text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
              }
            >
              {TAB_LABELS[id]}
              {showExchangeBadge ? (
                <span className="portal-nav-badge min-w-[1.1rem] px-1 text-[9px] leading-4">
                  {waitingReplyCount}
                </span>
              ) : null}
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