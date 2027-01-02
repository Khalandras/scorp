import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { matterOriginLabel, matterStatusLabel } from "@/lib/matter-labels";
import {
  AssignmentRole,
  MatterOrigin,
  MatterStatus,
  type MatterType,
} from "@khalandras/db-scorp";

type RowMatter = {
  id: string;
  number: string;
  title: string;
  type: MatterType;
  origin: MatterOrigin;
  status: MatterStatus;
  updatedAt: Date;
  nextDeadlineAt: Date | null;
  organizationId?: string | null;
  clientRecord: { displayName: string } | null;
  assignments: {
    role: AssignmentRole;
    user: { profile: { displayName: string } | null; discordUsername: string };
  }[];
  bordereauLine?: string | null;
};

export function MatterListRow({
  matter,
  organizationDisplayName,
}: {
  matter: RowMatter;
  organizationDisplayName?: string | null;
}) {
  const lead = matter.assignments.find((a) => a.role === AssignmentRole.LEAD);
  const leadName =
    lead?.user.profile?.displayName ?? lead?.user.discordUsername ?? "Non assigné";
  const commis = matter.origin === MatterOrigin.COMMIS_OFFICE;
  const urgent =
    matter.nextDeadlineAt &&
    matter.nextDeadlineAt.getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000 &&
    matter.nextDeadlineAt.getTime() > Date.now();

  return (
    <PortalTransitionLink
      href={`/portal/matters/${matter.id}`}
      className={`portal-card portal-card--holo scorp-card-lift scorp-focus-ring block p-4 ${
        commis ? "border-l-2 border-l-[var(--scorp-gold)]" : ""
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="text-xs text-[var(--scorp-muted)]">{matter.number}</span>
        <span className="text-xs text-[var(--scorp-muted)]">
          {matter.updatedAt.toLocaleDateString("fr-FR")}
        </span>
      </div>
      <p className="font-medium text-white">{matter.title}</p>
      <p className="mt-1 text-sm text-[var(--scorp-muted)]">
        {matter.clientRecord?.displayName ?? "Personne assistée non renseignée"}
      </p>
      {matter.nextDeadlineAt && matter.status !== MatterStatus.CLOSED ? (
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
      {matter.bordereauLine ? (
        <p className="mt-1.5 text-xs text-[var(--scorp-gold)]/90">{matter.bordereauLine}</p>
      ) : null}
      <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
        <span className="text-[var(--scorp-muted)]">En charge : {leadName}</span>
      </div>
    </PortalTransitionLink>
  );
}

function Badge({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <span
      className={
        muted
          ? "rounded border border-[var(--scorp-border)] px-2 py-0.5 text-[var(--scorp-muted)]"
          : "rounded border border-[var(--scorp-gold)]/40 px-2 py-0.5 text-[var(--scorp-gold)]"
      }
    >
      {children}
    </span>
  );
}