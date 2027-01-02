"use client";

import Link from "next/link";
import { facadePortalNav } from "@/content/facade";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import {
  portalScrollTabLinkClassName,
  portalScrollTabsNavClassName,
  useScrollActiveTabIntoView,
} from "@/lib/portal/use-scroll-active-tab";
import { EmployerOrgCard } from "@/components/portal/contracts/EmployerOrgCard";
import { OrgQuickDrawer } from "@/components/portal/crm/OrgQuickDrawer";
import { NewMandatPanel } from "@/components/portal/mandats/NewMandatPanel";
import { StructuresToolbar, type StructuresQuickFilter } from "@/components/portal/mandats/StructuresToolbar";
import { MobileRevealList } from "@/components/ui/MobileRevealList";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { filterEmployerOrgs } from "@/lib/portal/filter-orgs-locally";
import { mergeSearchParams } from "@/lib/portal/merge-search-params";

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
  crmStage: string;
  accountTier: string;
  healthStatus: "green" | "orange" | "red";
  healthHint: string;
  hasFinalMandate: boolean;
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

const PIPELINE_COLUMNS: { id: string; label: string; stages: string[] }[] = [
  { id: "targets", label: "Cibles / Contactés", stages: ["PROSPECT", "CONTACTED"] },
  { id: "proposal", label: "Proposition envoyée", stages: ["PROPOSAL"] },
  { id: "active", label: "Partenaires actifs", stages: ["ACTIVE"] },
  { id: "renewal", label: "À renouveler", stages: ["RENEWAL"] },
];

function tabHref(tab: HubTab, searchParams: URLSearchParams, pathname: string) {
  const q = new URLSearchParams(searchParams.toString());
  q.set("tab", tab);
  if (tab !== "structures") q.delete("q");
  return `${pathname}?${q.toString()}`;
}

function applyQuickFilter(
  orgs: OrgCardData[],
  quickFilter: StructuresQuickFilter,
  negotiatingOrgIds: Set<string>,
): OrgCardData[] {
  if (quickFilter === "active_partners") {
    return orgs.filter((o) => o.crmStage === "ACTIVE" || o.hasFinalMandate);
  }
  if (quickFilter === "negotiation") {
    return orgs.filter(
      (o) =>
        o.crmStage === "PROPOSAL" ||
        o.crmStage === "CONTACTED" ||
        negotiatingOrgIds.has(o.id),
    );
  }
  if (quickFilter === "alerts") {
    return orgs.filter((o) => o.healthStatus !== "green");
  }
  return orgs;
}

function PipelineCard({
  org,
  staff,
  onPreview,
  onStageChange,
}: {
  org: OrgCardData;
  staff: boolean;
  onPreview: () => void;
  onStageChange: (orgId: string, stage: string) => void;
}) {
  const healthDot =
    org.healthStatus === "red" ? "🔴" : org.healthStatus === "orange" ? "🟠" : "🟢";

  return (
    <div className="rounded border border-white/10 bg-black/20 p-2 text-xs">
      <div className="flex items-start justify-between gap-1">
        <button type="button" className="scorp-link text-left text-white" onClick={onPreview}>
          {org.displayName}
        </button>
        <span title={org.healthHint}>{healthDot}</span>
      </div>
      {staff ? (
        <select
          className="mt-2 w-full scorp-field text-xs"
          value={org.crmStage}
          onChange={(e) => onStageChange(org.id, e.target.value)}
        >
          {["PROSPECT", "CONTACTED", "PROPOSAL", "ACTIVE", "RENEWAL"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );
}

export function MandatsClientsWorkspace({
  orgs,
  negotiatingOrgIds: negotiatingOrgIdsList,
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
  negotiatingOrgIds: string[];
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filterText, setFilterText] = useState(initialQ);
  const [quickFilter, setQuickFilter] = useState<StructuresQuickFilter>("all");
  const [drawerOrgId, setDrawerOrgId] = useState<string | null>(null);
  const debouncedFilter = useDebouncedValue(filterText, 150);
  const negotiatingOrgIds = useMemo(
    () => new Set(negotiatingOrgIdsList),
    [negotiatingOrgIdsList],
  );

  const structuresView = searchParams.get("view") === "pipeline" ? "pipeline" : "grid";

  const setView = useCallback(
    (view: "grid" | "pipeline") => {
      const next = mergeSearchParams(searchParams, { view: view === "grid" ? undefined : view });
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname, router, searchParams],
  );

  const rawTab = searchParams.get("tab");
  const allowed: HubTab[] = showUnassigned
    ? ["structures", "unassigned", "individuals"]
    : staff
      ? ["structures", "individuals"]
      : ["structures"];
  const tab: HubTab = allowed.includes(rawTab as HubTab) ? (rawTab as HubTab) : "structures";
  const navRef = useRef<HTMLElement>(null);
  useScrollActiveTabIntoView(navRef, tab);

  const filteredOrgs = useMemo(() => {
    const byText = filterEmployerOrgs(orgs, debouncedFilter);
    return applyQuickFilter(byText, quickFilter, negotiatingOrgIds);
  }, [orgs, debouncedFilter, quickFilter, negotiatingOrgIds]);

  const patchStage = useCallback(
    async (orgId: string, crmStage: string) => {
      await fetch(`/api/portal/employer-orgs/${encodeURIComponent(orgId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crmStage }),
      });
      router.refresh();
    },
    [router],
  );

  return (
    <div className="space-y-4">
      <nav
        ref={navRef}
        className={portalScrollTabsNavClassName}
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
              data-tab-active={tab === id ? "true" : undefined}
              className={portalScrollTabLinkClassName(tab === id)}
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
            structuresView={structuresView}
            onStructuresViewChange={setView}
          />
          {createOrgFormPanel}
          {filteredOrgs.length === 0 ? (
            <p className="portal-card p-4 text-sm text-[var(--scorp-muted)]">
              {orgs.length === 0
                ? "Aucune structure. Créez une fiche employeur ci-dessus."
                : "Aucune structure ne correspond à la recherche ou au filtre."}
            </p>
          ) : structuresView === "pipeline" ? (
            <div className="grid gap-3 lg:grid-cols-4">
              {PIPELINE_COLUMNS.map((col) => {
                const columnOrgs = filteredOrgs.filter((o) => col.stages.includes(o.crmStage));
                return (
                  <div key={col.id}>
                    <h3 className="font-portal-mono mb-2 text-xs uppercase tracking-wider text-[var(--scorp-muted)]">
                      {col.label}
                    </h3>
                    <div className="space-y-2">
                      {columnOrgs.map((o) => (
                        <PipelineCard
                          key={o.id}
                          org={o}
                          staff={staff}
                          onPreview={() => setDrawerOrgId(o.id)}
                          onStageChange={(id, stage) => void patchStage(id, stage)}
                        />
                      ))}
                      {columnOrgs.length === 0 ? (
                        <p className="text-xs text-[var(--scorp-muted)]">Vide</p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <MobileRevealList
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              resetKey={`${quickFilter}|${debouncedFilter.trim()}`}
              items={filteredOrgs.map((o) => ({
                key: o.id,
                node: (
                  <EmployerOrgCard
                    staff={staff}
                    canGenerateMandats={canGenerateMandats}
                    onQuickPreview={() => setDrawerOrgId(o.id)}
                    {...o}
                  />
                ),
              }))}
            />
          )}
          {footerLinks}
          <OrgQuickDrawer
            orgId={drawerOrgId}
            open={drawerOrgId != null}
            onClose={() => setDrawerOrgId(null)}
          />
        </>
      ) : null}

      {tab === "unassigned" && showUnassigned ? (
        <div className="space-y-4">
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
        <div className="portal-card space-y-3 p-4 text-sm text-[var(--scorp-muted)]">
          <p>Les mandats pour particuliers arriveront dans une prochaine version (fiche client directe).</p>
          <Link href="/portal/matters" className="scorp-link text-xs">
            {facadePortalNav.mattersClient}
          </Link>
        </div>
      ) : null}
    </div>
  );
}