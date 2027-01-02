import Link from "next/link";
import { facadePortalNav } from "@/content/facade";
import type { PortalCockpitMetrics } from "@/lib/portal/cockpit-metrics";

function hasAnyAlert(m: PortalCockpitMetrics): boolean {
  return (
    m.waitingInboxCount > 0 ||
    m.urgentDeadlinesCount > 0 ||
    m.pendingB2bCount > 0 ||
    m.unassignedMattersCount > 0 ||
    m.pendingAccountClaimsCount > 0 ||
    m.pendingPatronOrgClaimsCount > 0 ||
    m.selfServiceOrgsUnacknowledged > 0 ||
    m.clientActsReviewCount > 0 ||
    m.clientActsNewsCount > 0
  );
}

type AlertTile = {
  href: string;
  label: string;
  detail: string;
};

export function PortalPriorityAlerts({
  metrics,
  clientFacing = false,
}: {
  metrics: PortalCockpitMetrics;
  clientFacing?: boolean;
}) {
  if (!hasAnyAlert(metrics)) return null;

  const tiles: AlertTile[] = [];

  if (metrics.waitingInboxCount > 0) {
    tiles.push({
      href: "/portal/inbox",
      label: clientFacing ? facadePortalNav.inboxClient : facadePortalNav.inboxStaff,
      detail: `${metrics.waitingInboxCount} en attente de réponse`,
    });
  }
  if (metrics.clientActsReviewCount > 0) {
    tiles.push({
      href: "/portal/tools/legal-acts?status=review",
      label: "Actes clients",
      detail: `${metrics.clientActsReviewCount} à valider`,
    });
  }
  if (metrics.clientActsNewsCount > 0) {
    tiles.push({
      href: "/portal/actes",
      label: "Mes actes",
      detail: `Réponse du cabinet : ${metrics.clientActsNewsCount}`,
    });
  }
  if (metrics.urgentDeadlinesCount > 0) {
    tiles.push({
      href: "/portal/matters?status=OPEN",
      label: "Échéances",
      detail: `${metrics.urgentDeadlinesCount} dans les 7 jours`,
    });
  }
  if (metrics.pendingB2bCount > 0) {
    tiles.push({
      href: "/portal/tools/contracts",
      label: clientFacing ? facadePortalNav.alertPartnerships : "Conventions B2B",
      detail: `${metrics.pendingB2bCount} à traiter`,
    });
  }
  if (metrics.unassignedMattersCount > 0) {
    tiles.push({
      href: "/portal/matters?assigned=all",
      label: "Dossiers sans référent",
      detail: `${metrics.unassignedMattersCount} sans responsable`,
    });
  }
  if (metrics.pendingAccountClaimsCount > 0) {
    tiles.push({
      href: "/portal/reviews/claims",
      label: "Accréditations",
      detail: `${metrics.pendingAccountClaimsCount} à valider`,
    });
  }
  if (metrics.pendingPatronOrgClaimsCount > 0) {
    tiles.push({
      href: "/portal/tools/contracts",
      label: "Rattachements structure",
      detail: `${metrics.pendingPatronOrgClaimsCount} en attente sur vos structures`,
    });
  }
  if (metrics.selfServiceOrgsUnacknowledged > 0) {
    tiles.push({
      href: "/portal/reviews/structures",
      label: "Structures auto-enregistrées",
      detail: `${metrics.selfServiceOrgsUnacknowledged} à prendre en compte`,
    });
  }

  return (
    <div
      className="mt-6 rounded border border-[var(--portal-border)] bg-[color-mix(in_srgb,var(--portal-cyber-surface)_90%,transparent)] p-4"
      role="region"
      aria-label="Priorités"
    >
      <p className="portal-signal-label text-[var(--portal-cyber-accent-dim)]">À traiter</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.href}>
            <Link
              href={tile.href}
              className="scorp-focus-ring portal-card flex flex-col gap-1 border border-[var(--portal-border)] p-3 text-sm transition hover:border-[var(--scorp-gold)]"
            >
              <span className="font-display text-white">{tile.label}</span>
              <span className="font-portal-mono text-[11px] text-[var(--scorp-gold)]">
                {tile.detail}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}