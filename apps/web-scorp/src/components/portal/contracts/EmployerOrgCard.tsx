"use client";

import Link from "next/link";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { ContractsNewButton } from "@/components/portal/contracts/ContractsNewButton";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function CountTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex-1 rounded border border-white/10 bg-black/15 px-2 py-1.5 text-center">
      <p className="text-[9px] uppercase tracking-wide text-[var(--scorp-muted)]">{label}</p>
      <p
        className={`font-portal-mono mt-0.5 text-sm tabular-nums ${value > 0 ? "text-[var(--scorp-gold)]" : "text-white/70"}`}
      >
        {value}
      </p>
    </div>
  );
}

const footerActionClass =
  "scorp-focus-ring relative rounded border border-[var(--portal-border)] px-2 py-1 text-[10px] text-white hover:border-[var(--scorp-gold)] hover:text-[var(--scorp-gold)]";

export function EmployerOrgCard({
  id,
  displayName,
  legalName,
  representativeName,
  hasPatronAccount,
  legalFormLabel,
  logoStorageKey,
  sectorLabel,
  counts,
  staff,
  canGenerateMandats,
  crmStage,
  accountTier,
  healthStatus = "green",
  healthHint = "",
  onQuickPreview,
}: {
  id: string;
  displayName: string;
  legalName: string;
  representativeName: string | null;
  hasPatronAccount: boolean;
  legalFormLabel: string | null;
  logoStorageKey: string | null;
  sectorLabel?: string | null;
  /** conventions = mandats cabinet (ClientEngagement), pas les contrats B2B */
  counts: { cdi: number; conventions: number; affaires: number };
  staff: boolean;
  canGenerateMandats?: boolean;
  crmStage?: string;
  accountTier?: string;
  healthStatus?: "green" | "orange" | "red";
  healthHint?: string;
  onQuickPreview?: () => void;
}) {
  const healthDot =
    healthStatus === "red" ? "🔴" : healthStatus === "orange" ? "🟠" : "🟢";
  const logoUrl = logoStorageKey
    ? `/api/portal/employer-orgs/${id}/logo?v=${encodeURIComponent(logoStorageKey)}`
    : null;
  const dossierHref = `/portal/tools/contracts/org/${encodeURIComponent(id)}`;
  const mandatHref = `/portal/tools/engagements?orgId=${encodeURIComponent(id)}&template=enterprise_mandate`;

  return (
    <article className="portal-card portal-card--holo group relative flex h-full flex-col gap-2 p-4 transition-colors hover:border-[color-mix(in_srgb,var(--scorp-gold)_40%,transparent)]">
      <PortalTransitionLink
        href={dossierHref}
        prefetch
        className="portal-card-hit scorp-focus-ring rounded-[inherit]"
        aria-label={`Ouvrir le dossier ${displayName}`}
      >
        <span className="sr-only">Ouvrir le dossier</span>
      </PortalTransitionLink>
      <span
        className="pointer-events-none absolute right-3 top-3 z-[2] text-sm text-[var(--scorp-muted)] transition-colors group-hover:text-[var(--scorp-gold)]"
        aria-hidden
      >
        ↗
      </span>
      <div className="pointer-events-none relative z-[2] flex flex-col gap-2">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className="employer-logo-plate flex size-12 shrink-0 items-center justify-center overflow-hidden rounded border border-white/10 p-1"
            aria-hidden
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" className="size-full object-contain" />
            ) : (
              <span className="text-xs font-medium text-white/80">{initialsFromName(displayName)}</span>
            )}
          </div>
          <div className="min-w-0 flex-1 pr-6">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm" title={healthHint}>
                {healthDot}
              </span>
              <h3 className="truncate text-sm font-medium text-white">{displayName}</h3>
              {accountTier === "S" ? (
                <span className="rounded border border-[var(--scorp-gold)]/50 px-1 py-0.5 font-portal-mono text-[8px] uppercase tracking-wide text-[var(--scorp-gold)]">
                  Tier S
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-xs text-[var(--scorp-muted)]">{legalName}</p>
            {sectorLabel || legalFormLabel ? (
              <p className="mt-1 text-[10px] text-[var(--scorp-muted)]">
                {sectorLabel}
                {sectorLabel && legalFormLabel ? " · " : null}
                {legalFormLabel}
              </p>
            ) : null}
          </div>
        </div>
        {representativeName || (staff && !hasPatronAccount) ? (
          <div className="text-[10px] text-[var(--scorp-muted)]">
            {representativeName ? (
              <span>
                Dir. : {representativeName}
                {staff && !hasPatronAccount ? (
                  <span className="ml-1.5 rounded border border-amber-500/40 bg-amber-950/40 px-1 py-0.5 text-[9px] text-amber-200/90">
                    Compte non rattaché
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="rounded border border-amber-500/40 bg-amber-950/40 px-1 py-0.5 text-[9px] text-amber-200/90">
                Dirigeant à assigner
              </span>
            )}
          </div>
        ) : null}
        <div className="flex gap-2">
          <CountTile label="CDI" value={counts.cdi} />
          <CountTile label="Mandats" value={counts.conventions} />
          <CountTile label="Affaires" value={counts.affaires} />
        </div>
      </div>
      <div className="pointer-events-auto relative z-[2] mt-auto flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <ContractsNewButton organizationId={id} label="+ CDI" compact />
        {canGenerateMandats ? (
          <Link href={mandatHref} className={footerActionClass} onClick={(e) => e.stopPropagation()}>
            + Mandat S·CORP
          </Link>
        ) : null}
        <Link
          href={`/portal/conventions/new?authorOrgId=${encodeURIComponent(id)}`}
          className={footerActionClass}
          onClick={(e) => e.stopPropagation()}
        >
          + Convention B2B
        </Link>
        {onQuickPreview ? (
          <button
            type="button"
            className={footerActionClass}
            onClick={(e) => {
              e.stopPropagation();
              onQuickPreview();
            }}
          >
            Aperçu
          </button>
        ) : null}
        <Link
          href={dossierHref}
          className="relative ml-auto text-[10px] text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
          onClick={(e) => e.stopPropagation()}
        >
          Dossier ↗
        </Link>
      </div>
    </article>
  );
}