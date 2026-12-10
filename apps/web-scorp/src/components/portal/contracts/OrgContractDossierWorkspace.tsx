"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export type OrgDossierTab = "identite" | "personnel" | "mandats" | "partenaires" | "affaires" | "echanges";

const TAB_LABELS: Record<OrgDossierTab, string> = {
  identite: "Identité",
  personnel: "Personnel",
  mandats: "Mandats cabinet",
  partenaires: "Contrats entre structures",
  affaires: "Affaires",
  echanges: "Échanges",
};

const LEGACY_TAB: Record<string, OrgDossierTab> = {
  conventions: "mandats",
};

function tabHref(tab: OrgDossierTab, searchParams: URLSearchParams, orgId: string) {
  const q = new URLSearchParams(searchParams.toString());
  q.set("tab", tab);
  return `/portal/tools/contracts/org/${orgId}?${q.toString()}`;
}

export function OrgContractDossierWorkspace({
  orgId,
  displayName,
  legalName,
  clientRecordId,
  identity,
  personnel,
  cabinetMandatesPanel,
  partenairesPanel,
  affaires,
  echanges,
  actions,
  interactionBar,
}: {
  orgId: string;
  displayName: string;
  legalName: string;
  clientRecordId: string | null;
  identity: ReactNode;
  personnel: ReactNode;
  cabinetMandatesPanel: ReactNode;
  partenairesPanel: ReactNode;
  affaires: ReactNode;
  echanges: ReactNode;
  actions: ReactNode;
  interactionBar?: ReactNode;
}) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("tab");
  const allowed: OrgDossierTab[] = [
    "identite",
    "personnel",
    "mandats",
    "partenaires",
    "affaires",
    "echanges",
  ];
  const resolvedRaw = raw && LEGACY_TAB[raw] ? LEGACY_TAB[raw] : raw;
  const tab: OrgDossierTab = allowed.includes(resolvedRaw as OrgDossierTab)
    ? (resolvedRaw as OrgDossierTab)
    : "personnel";

  const panels: Record<OrgDossierTab, ReactNode> = {
    identite: identity,
    personnel,
    mandats: cabinetMandatesPanel,
    partenaires: partenairesPanel,
    affaires,
    echanges,
  };

  return (
    <div className="space-y-6">
      <div>
        <Link href="/portal/tools/contracts" className="text-xs text-[var(--scorp-muted)] underline">
          Mandats clients
        </Link>
        <h1 className="mt-2 font-display text-xl text-white">{displayName}</h1>
        <p className="text-sm text-[var(--scorp-muted)]">{legalName}</p>
      </div>
      {interactionBar}
      <div className="flex flex-wrap gap-2">{actions}</div>
      {clientRecordId ? (
        <p className="text-xs text-[var(--scorp-muted)]">
          <Link href={`/portal/entreprise/${orgId}`} className="scorp-link">
            Portail entreprise cliente
          </Link>
        </p>
      ) : null}
      <nav
        className="font-portal-mono flex flex-wrap gap-2 border-b border-[var(--portal-border)] pb-3 text-xs"
        aria-label="Sections du dossier structure"
      >
        {allowed.map((id) => (
          <Link
            key={id}
            href={tabHref(id, searchParams, orgId)}
            className={
              tab === id
                ? "rounded border border-[var(--scorp-gold)] px-3 py-1 text-[var(--scorp-gold)]"
                : "rounded border border-transparent px-3 py-1 text-[var(--scorp-muted)] hover:text-white"
            }
          >
            {TAB_LABELS[id]}
          </Link>
        ))}
      </nav>
      <div>{panels[tab]}</div>
    </div>
  );
}