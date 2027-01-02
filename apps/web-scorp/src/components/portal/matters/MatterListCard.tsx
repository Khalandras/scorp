"use client";

import Link from "next/link";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { matterOriginLabel, matterStatusLabel } from "@/lib/matter-labels";
import { MatterFavoriteToggle } from "@/components/portal/matters/MatterFavoriteToggle";
import { AssignmentRole, MatterOrigin, MatterStatus, type MatterType } from "@khalandras/db-scorp";

type RowMatter = {
  id: string;
  number: string;
  title: string;
  type: MatterType;
  origin: MatterOrigin;
  status: MatterStatus;
  openedAt: string;
  factsAt?: string | null;
  referenceAt?: string;
  nextDeadlineAt: string | null;
  organizationId?: string | null;
  clientRecord: { id: string; displayName: string } | null;
  assignments: {
    role: AssignmentRole;
    user: { profile: { displayName: string } | null; discordUsername: string };
  }[];
  isFavorite?: boolean;
  bordereauLine?: string | null;
};

function Badge({
  children,
  muted,
}: {
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 ${
        muted
          ? "border-white/15 text-[var(--scorp-muted)]"
          : "border-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)] text-white/90"
      }`}
    >
      {children}
    </span>
  );
}

export function MatterListCard({
  matter,
  organizationDisplayName,
  staffMode = false,
}: {
  matter: RowMatter;
  organizationDisplayName?: string | null;
  staffMode?: boolean;
}) {
  const lead = matter.assignments.find((a) => a.role === AssignmentRole.LEAD);
  const leadName =
    lead?.user.profile?.displayName ?? lead?.user.discordUsername ?? "Non assigné";
  const commis = matter.origin === MatterOrigin.COMMIS_OFFICE;
  const referenceDate = new Date(matter.referenceAt ?? matter.factsAt ?? matter.openedAt);
  const dateLabel = commis ? "Date réf." : "Ouverture";
  const urgent =
    matter.nextDeadlineAt &&
    new Date(matter.nextDeadlineAt).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000 &&
    new Date(matter.nextDeadlineAt).getTime() > Date.now();

  const cardClass = `portal-card portal-card--holo scorp-card-lift group relative p-3 h-full flex flex-col transition-colors hover:border-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)] ${
    commis ? "border-l-2 border-l-[var(--scorp-gold)]" : ""
  }`;

  return (
    <article className={cardClass}>
      <PortalTransitionLink
        href={`/portal/matters/${matter.id}`}
        prefetch
        className="portal-card-hit scorp-focus-ring rounded-[inherit]"
        aria-label={`Ouvrir l'affaire ${matter.title}`}
      >
        <span className="sr-only">Ouvrir l&apos;affaire</span>
      </PortalTransitionLink>
      <div className="pointer-events-none relative z-[1] flex min-h-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2 text-xs text-[var(--scorp-muted)]">
          <span title="Référence et date">
            Réf. {matter.number} · {dateLabel} {referenceDate.toLocaleDateString("fr-FR")}
          </span>
          <span className="pointer-events-auto">
            <MatterFavoriteToggle matterId={matter.id} initialFavorite={Boolean(matter.isFavorite)} />
          </span>
        </div>
        <h2 className="mt-1 line-clamp-2 font-medium text-white group-hover:text-[var(--scorp-gold)]">
          {matter.title}
        </h2>
        <p className="mt-0.5 text-sm">
          {matter.clientRecord?.id && staffMode ? (
            <Link
              href={`/portal/clients/${matter.clientRecord.id}`}
              className="scorp-focus-ring pointer-events-auto relative font-medium text-[var(--scorp-gold)] hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {matter.clientRecord.displayName}
            </Link>
          ) : (
            <span className="text-[var(--scorp-muted)]">
              {matter.clientRecord?.displayName ?? "Personne assistée non renseignée"}
            </span>
          )}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          {matter.organizationId ? (
            <Badge>
              Entreprise
              {organizationDisplayName ? ` · ${organizationDisplayName}` : ""}
            </Badge>
          ) : (
            <Badge muted>Perso</Badge>
          )}
          <Badge>{matterOriginLabel[matter.origin]}</Badge>
          <Badge muted>{matterStatusLabel[matter.status]}</Badge>
          {commis ? <Badge>Commis</Badge> : null}
          {matter.nextDeadlineAt && matter.status !== MatterStatus.CLOSED ? (
            <span className={`${urgent ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"}`}>
              Éch. {new Date(matter.nextDeadlineAt).toLocaleDateString("fr-FR")}
            </span>
          ) : null}
        </div>
        {matter.bordereauLine ? (
          <p className="mt-1.5 text-xs text-[var(--scorp-gold)]/90">{matter.bordereauLine}</p>
        ) : null}
        <p className={`text-xs text-[var(--scorp-muted)] ${matter.bordereauLine ? "mt-0.5" : "mt-1.5"}`}>
          En charge : {leadName}
        </p>
      </div>
    </article>
  );
}