"use client";

import Link from "next/link";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function EmployerOrgCard({
  id,
  displayName,
  legalName,
  logoStorageKey,
  sectorLabel,
  counts,
}: {
  id: string;
  displayName: string;
  legalName: string;
  logoStorageKey: string | null;
  sectorLabel?: string | null;
  /** conventions = mandats cabinet (ClientEngagement), pas les contrats B2B */
  counts: { cdi: number; conventions: number; affaires: number };
}) {
  const logoUrl = logoStorageKey
    ? `/api/portal/employer-orgs/${id}/logo?v=${encodeURIComponent(logoStorageKey)}`
    : null;

  return (
    <article className="portal-card p-4 flex flex-col gap-3 h-full">
      <div className="flex items-start gap-3 min-w-0">
        <div
          className="employer-logo-plate shrink-0 size-12 rounded border border-white/10 flex items-center justify-center overflow-hidden p-1"
          aria-hidden
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="size-full object-contain" />
          ) : (
            <span className="text-xs font-medium text-white/80">{initialsFromName(displayName)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium text-white truncate">{displayName}</h3>
          <p className="text-xs text-[var(--scorp-muted)] mt-0.5 truncate">{legalName}</p>
          {sectorLabel ? <p className="text-[10px] text-[var(--scorp-muted)] mt-1">{sectorLabel}</p> : null}
        </div>
      </div>
      <p className="text-xs text-[var(--scorp-muted)]">
        {counts.cdi} CDI · {counts.conventions} mandat{counts.conventions === 1 ? "" : "s"} · {counts.affaires} affaire
        {counts.affaires === 1 ? "" : "s"} ouverte{counts.affaires === 1 ? "" : "s"}
      </p>
      <Link
        href={`/portal/tools/contracts/org/${encodeURIComponent(id)}`}
        className="scorp-btn-primary scorp-focus-ring mt-auto w-full text-center px-3 py-2 text-xs"
      >
        Ouvrir le dossier
      </Link>
    </article>
  );
}