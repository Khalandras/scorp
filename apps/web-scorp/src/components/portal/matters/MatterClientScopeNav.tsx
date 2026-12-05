"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MatterListSearchParams } from "@/lib/matter-list-query";
import type { PortalOrgOption } from "@/lib/matter-portal-orgs";

function buildHref(
  scope: MatterListSearchParams["scope"],
  params: MatterListSearchParams,
  orgId?: string,
) {
  const q = new URLSearchParams();
  if (params.q) q.set("q", params.q);
  if (params.type) q.set("type", params.type);
  if (params.origin) q.set("origin", params.origin);
  if (params.status) q.set("status", params.status);
  if (scope) q.set("scope", scope);
  if (orgId) q.set("orgId", orgId);
  const qs = q.toString();
  return qs ? `/portal/matters?${qs}` : "/portal/matters";
}

export function MatterClientScopeNav({
  params,
  orgs,
  activeOrgId,
}: {
  params: MatterListSearchParams;
  orgs: PortalOrgOption[];
  activeOrgId?: string;
}) {
  const router = useRouter();
  if (orgs.length === 0) return null;

  const active = params.scope ?? "all";
  const orgForLinks = activeOrgId ?? orgs[0]?.id;

  const tabClass = (scope: string) =>
    `rounded border px-4 py-2 text-sm transition-colors ${
      active === scope
        ? "border-[color-mix(in_srgb,var(--scorp-gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--scorp-gold)_14%,transparent)] text-[var(--scorp-gold)]"
        : "border-[var(--scorp-border)] text-[var(--scorp-muted)] hover:border-[color-mix(in_srgb,var(--scorp-gold)_25%,transparent)] hover:text-white"
    }`;

  return (
    <div className="portal-card portal-card--holo mt-6 p-4">
      <p className="portal-signal-label text-[var(--portal-cyber-accent-dim)]">Périmètre</p>
      <nav className="mt-3 flex flex-wrap gap-2" aria-label="Périmètre dossiers">
        <Link href={buildHref("all", params)} className={tabClass("all")}>
          Tout
        </Link>
        <Link href={buildHref("personal", params)} className={tabClass("personal")}>
          Mes affaires
        </Link>
        <Link
          href={buildHref("org", params, orgForLinks)}
          className={tabClass("org")}
        >
          Entreprise
        </Link>
      </nav>
      {orgs.length > 1 && (active === "org" || active === "all") ? (
        <label className="mt-4 block text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">Structure</span>
          <select
            className="mt-1 w-full max-w-md"
            value={activeOrgId ?? orgs[0]?.id ?? ""}
            onChange={(e) => {
              const id = e.target.value;
              const scope = active === "all" ? "org" : active;
              router.push(buildHref(scope, params, id));
            }}
          >
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.displayName}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}