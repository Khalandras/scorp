"use client";

import Link from "next/link";
import { matterOriginLabel, matterStatusLabel } from "@/lib/matter-labels";
import { MatterFavoriteToggle } from "@/components/portal/matters/MatterFavoriteToggle";
import { AssignmentRole, MatterOrigin, type MatterStatus, type MatterType } from "@khalandras/db-scorp";

type RowMatter = {
  id: string;
  number: string;
  title: string;
  type: MatterType;
  origin: MatterOrigin;
  status: MatterStatus;
  openedAt: Date;
  factsAt?: Date | null;
  nextDeadlineAt: Date | null;
  organizationId?: string | null;
  clientRecord: { id: string; displayName: string } | null;
  assignments: {
    role: AssignmentRole;
    user: { profile: { displayName: string } | null; discordUsername: string };
  }[];
  isFavorite?: boolean;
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
  const referenceDate = commis ? (matter.factsAt ?? matter.openedAt) : matter.openedAt;
  const dateLabel = commis ? "Date réf." : "Ouverture";
  const urgent =
    matter.nextDeadlineAt &&
    matter.nextDeadlineAt.getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000 &&
    matter.nextDeadlineAt.getTime() > Date.now();

  const cardClass = `portal-card portal-card--holo scorp-card-lift p-4 h-full flex flex-col ${
    commis ? "border-l-2 border-l-[var(--scorp-gold)]" : ""
  }`;

  return (
    <article className={cardClass}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs text-[var(--scorp-muted)]" title="Référence dossier">
          Réf. {matter.number}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--scorp-muted)]" title="Date de référence dossier / bordereau">
            {dateLabel} {referenceDate.toLocaleDateString("fr-FR")}
          </span>
          <MatterFavoriteToggle matterId={matter.id} initialFavorite={Boolean(matter.isFavorite)} />
        </div>
      </div>
      <Link
        href={`/portal/matters/${matter.id}`}
        className="scorp-focus-ring font-medium text-white mt-1 hover:text-[var(--scorp-gold)]"
      >
        {matter.title}
      </Link>
      <p className="mt-1 text-sm text-[var(--scorp-muted)]">
        {matter.clientRecord?.id && staffMode ? (
          <Link
            href={`/portal/clients/${matter.clientRecord.id}`}
            className="scorp-link text-white/90 hover:text-[var(--scorp-gold)]"
          >
            {matter.clientRecord.displayName}
          </Link>
        ) : (
          (matter.clientRecord?.displayName ?? "Personne assistée non renseignée")
        )}
      </p>
      {matter.nextDeadlineAt ? (
        <p className={`mt-2 text-xs ${urgent ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"}`}>
          Échéance {matter.nextDeadlineAt.toLocaleDateString("fr-FR")}
          {urgent ? " · bientôt" : ""}
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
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
      </div>
      <p className="mt-2 text-xs text-[var(--scorp-muted)]">En charge : {leadName}</p>
    </article>
  );
}