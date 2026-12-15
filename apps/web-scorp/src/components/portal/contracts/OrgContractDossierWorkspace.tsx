"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, type ReactNode } from "react";
import {
  portalScrollTabLinkClassName,
  portalScrollTabsNavClassName,
  useScrollActiveTabIntoView,
} from "@/lib/portal/use-scroll-active-tab";
import { facadePortalNav } from "@/content/facade";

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
  displayName: _displayName,
  legalName: _legalName,
  clientRecordId,
  identity,
  personnel,
  cabinetMandatesPanel,
  partenairesPanel,
  affaires,
  echanges,
  actions,
  interactionBar,
  hubBackLabel,
}: {
  orgId: string;
  displayName: string;
  legalName: string;
  clientRecordId: string | null;
  hubBackLabel?: string;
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

  const navRef = useRef<HTMLElement>(null);
  useScrollActiveTabIntoView(navRef, tab);

  const panels: Record<OrgDossierTab, ReactNode> = {
    identite: identity,
    personnel,
    mandats: cabinetMandatesPanel,
    partenaires: partenairesPanel,
    affaires,
    echanges,
  };

  return (
    <div className="space-y-4">
      <Link href="/portal/tools/contracts" className="text-xs text-[var(--scorp-muted)] underline">
        {hubBackLabel ?? facadePortalNav.structureHub}
      </Link>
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
        ref={navRef}
        className={portalScrollTabsNavClassName}
        aria-label="Sections du dossier structure"
      >
        {allowed.map((id) => (
          <Link
            key={id}
            href={tabHref(id, searchParams, orgId)}
            data-tab-active={tab === id ? "true" : undefined}
            className={portalScrollTabLinkClassName(tab === id)}
          >
            {TAB_LABELS[id]}
          </Link>
        ))}
      </nav>
      <div>{panels[tab]}</div>
    </div>
  );
}