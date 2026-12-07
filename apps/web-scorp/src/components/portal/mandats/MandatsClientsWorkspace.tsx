"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { EmployerOrgCard } from "@/components/portal/contracts/EmployerOrgCard";
import { NewMandatPanel } from "@/components/portal/mandats/NewMandatPanel";
import { StructuresToolbar, type StructuresQuickFilter } from "@/components/portal/mandats/StructuresToolbar";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { filterEmployerOrgs } from "@/lib/portal/filter-orgs-locally";

export type HubTab = "structures" | "unassigned" | "individuals";

export type OrgCardData = {
  id: string;
  displayName: string;
  legalName: string;
  representativeName: string | null;
  hasPatronAccount: boolean;
  legalFormLabel: string | null;
  logoStorageKey: string | null;
  sectorLabel: string | null;
  counts: { cdi: number; conventions: number; affaires: number };
};

type UnassignedRow = {
  id: string;
  title: string;
  status: string;
  templateId: string;
  updatedAt: string;
};

type TemplateRow = { id: string; title: string; pole: string; category: string };

const TAB_LABELS: Record<HubTab, string> = {
  structures: "Structures",
  unassigned: "À classer",
  individuals: "Particuliers",
};

function tabHref(tab: HubTab, searchParams: URLSearchParams, pathname: string) {
  const q = new URLSearchParams(searchParams.toString());
  q.set("tab", tab);
  if (tab !== "structures") q.delete("q");
  return `${pathname}?${q.toString()}`;
}

function orgActivityTotal(counts: OrgCardData["counts"]): number {
  return counts.cdi + counts.conventions + counts.affaires;
}

function applyQuickFilter(orgs: OrgCardData[], quickFilter: StructuresQuickFilter): OrgCardData[] {
  if (quickFilter === "active") {
    return orgs.filter((o) => orgActivityTotal(o.counts) > 0);
  }
  if (quickFilter === "no_patron") {
    return orgs.filter((o) => !o.hasPatronAccount);
  }
  return orgs;
}

export function MandatsClientsWorkspace({
  orgs,
  initialQ,
  staff,
  showUnassigned,
  unassigned,
  templates,
  structuresToolbarExtras,
  footerLinks,
  createOrgFormPanel,
  canGenerateMandats = false,
}: {
  orgs: OrgCardData[];
  initialQ: string;
  staff: boolean;
  canGenerateMandats?: boolean;
  showUnassigned: boolean;
  unassigned: UnassignedRow[];
  templates: TemplateRow[];
  structuresToolbarExtras?: ReactNode;
  footerLinks: ReactNode;
  createOrgFormPanel?: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filterText, setFilterText] = useState(initialQ);
  const [quickFilter, setQuickFilter] = useState<StructuresQuickFilter>("all");
  const debouncedFilter = useDebouncedValue(filterText, 150);

  const rawTab = searchParams.get("tab");
  const allowed: HubTab[] = showUnassigned
    ? ["structures", "unassigned", "individuals"]
    : ["structures", "individuals"];
  const tab: HubTab = allowed.includes(rawTab as HubTab) ? (rawTab as HubTab) : "structures";

  const filteredOrgs = useMemo(() => {
    const byText = filterEmployerOrgs(orgs, debouncedFilter);
    return applyQuickFilter(byText, quickFilter);
  }, [orgs, debouncedFilter, quickFilter]);

  return (
    <div className="space-y-6">
      <nav
        className="font-portal-mono flex flex-wrap gap-2 border-b border-[var(--portal-border)] pb-3 text-xs"
        aria-label="Hub mandats clients"
      >
        {allowed.map((id) => {
          const label =
            id === "structures"
              ? `${TAB_LABELS[id]} (${orgs.length})`
              : id === "unassigned"
                ? `${TAB_LABELS[id]} (${unassigned.length})`
                : TAB_LABELS[id];
          return (
            <Link
              key={id}
              href={tabHref(id, searchParams, pathname)}
              className={
                tab === id
                  ? "rounded border border-[var(--scorp-gold)] px-3 py-1 text-[var(--scorp-gold)]"
                  : "rounded border border-transparent px-3 py-1 text-[var(--scorp-muted)] hover:text-white"
              }
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {tab === "structures" ? (
        <>
          <StructuresToolbar
            orgs={orgs}
            staff={staff}
            filterText={filterText}
            onFilterTextChange={setFilterText}
            filteredCount={filteredOrgs.length}
            quickFilter={quickFilter}
            onQuickFilterChange={setQuickFilter}
            createOrgAction={structuresToolbarExtras}
          />
          {createOrgFormPanel}
          {filteredOrgs.length === 0 ? (
            <p className="portal-card p-6 text-sm text-[var(--scorp-muted)]">
              {orgs.length === 0
                ? "Aucune structure. Créez une fiche employeur ci-dessus."
                : "Aucune structure ne correspond à la recherche ou au filtre."}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredOrgs.map((o) => (
                <EmployerOrgCard key={o.id} staff={staff} canGenerateMandats={canGenerateMandats} {...o} />
              ))}
            </div>
          )}
          {footerLinks}
        </>
      ) : null}

      {tab === "unassigned" && showUnassigned ? (
        <div className="space-y-6">
          <NewMandatPanel templates={templates} allowUnassigned />
          {unassigned.length === 0 ? (
            <p className="text-sm text-[var(--scorp-muted)]">Aucun mandat à classer.</p>
          ) : (
            <ul className="portal-card divide-y divide-[var(--scorp-border)] text-sm">
              {unassigned.map((e) => (
                <li key={e.id} className="px-4 py-3">
                  <Link href={`/portal/tools/engagements/${e.id}`} className="text-white hover:underline">
                    {e.title}
                  </Link>
                  <span className="mt-1 block text-xs text-[var(--scorp-muted)]">
                    {e.templateId} · {e.status} · {new Date(e.updatedAt).toLocaleDateString("fr-FR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {tab === "individuals" ? (
        <div className="portal-card space-y-3 p-6 text-sm text-[var(--scorp-muted)]">
          <p>Les mandats pour particuliers arriveront dans une prochaine version (fiche client directe).</p>
          <Link href="/portal/matters" className="scorp-link text-xs">
            Ouvrir Affaires
          </Link>
        </div>
      ) : null}
    </div>
  );
}