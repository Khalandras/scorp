import Link from "next/link";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { shortMatterTitle } from "@/lib/portal/short-matter-title";
import { matterStatusLabel } from "@/lib/matter-labels";
import type { RecentMatter } from "@/lib/portal/load-recent-matters";
import { MatterStatus } from "@khalandras/db-scorp";

export function RecentMattersStrip({ matters }: { matters: RecentMatter[] }) {
  if (matters.length === 0) return null;

  return (
    <section className="mt-6" aria-labelledby="recent-matters-title">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="recent-matters-title" className="font-display text-xl text-white">
          Derniers dossiers
        </h2>
        <Link href="/portal/matters" className="scorp-link text-sm">
          Toutes les affaires
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        {matters.map((m) => (
          <li key={m.id} className="min-w-0">
            <PortalTransitionLink
              href={`/portal/matters/${m.id}`}
              className="scorp-card-lift scorp-focus-ring portal-card portal-card--holo flex h-full flex-col p-3"
            >
              <span className="font-portal-mono truncate text-xs text-[var(--scorp-muted)]">{m.number}</span>
              <span className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-white">{shortMatterTitle(m.title, m.clientName)}</span>
              <span className="mt-1 truncate text-sm text-[var(--scorp-gold)]">
                {m.clientName ?? "Client non renseigné"}
              </span>
              <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-[var(--scorp-muted)]">
                <span
                  className={`rounded border px-1.5 py-0.5 ${
                    m.status === MatterStatus.OPEN
                      ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
                      : "border-[var(--portal-border)]"
                  }`}
                >
                  {matterStatusLabel[m.status]}
                </span>
                <time dateTime={m.referenceAt.toISOString()}>
                  {m.referenceAt.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}
                </time>
              </span>
            </PortalTransitionLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
