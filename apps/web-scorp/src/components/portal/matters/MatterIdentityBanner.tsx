import Link from "next/link";
import { matterOriginLabel, matterStatusLabel } from "@/lib/matter-labels";
import { MatterIdentityEdit } from "@/components/portal/matters/MatterIdentityEdit";
import type { MatterOrigin, MatterStatus } from "@khalandras/db-scorp";

export type MatterIdentityBannerProps = {
  matterId: string;
  number: string;
  title: string;
  titleLocked?: boolean;
  origin: MatterOrigin;
  status: MatterStatus;
  canEditNumber?: boolean;
  procedureHint: string | null;
  nextDeadlineAt: Date | null;
  clientRecordId: string | null;
  clientDisplayName: string | null;
  organizationId?: string | null;
  organizationDisplayName?: string | null;
  leadName: string | null;
  staff: boolean;
  ledgerAccess?: boolean;
  ledgerGateOpen?: boolean;
};

export function MatterIdentityBannerSticky(props: MatterIdentityBannerProps) {
  const {
    matterId,
    number,
    title,
    titleLocked = false,
    origin,
    status,
    canEditNumber = false,
    procedureHint,
    clientRecordId,
    clientDisplayName,
    organizationId,
    organizationDisplayName,
    leadName,
    staff,
    ledgerAccess = false,
    ledgerGateOpen = false,
  } = props;

  return (
    <section className="portal-card portal-card--holo mt-2 p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="portal-signal-label">Réf. {number}</p>
        <p className="text-xs text-[var(--scorp-muted)]">
          {matterOriginLabel[origin]} · {matterStatusLabel[status]}
        </p>
      </div>
      <h1 className="scorp-serif text-xl text-white sm:text-2xl">{title}</h1>
      {staff ? (
        <MatterIdentityEdit
          matterId={matterId}
          title={title}
          number={number}
          titleLocked={titleLocked}
          canEditNumber={canEditNumber}
        />
      ) : null}

      <p className="mt-2 text-xs text-[var(--scorp-muted)]">
        <span className="text-white">
          {clientRecordId ? (
            <Link href={`/portal/clients/${clientRecordId}`} className="scorp-link">
              {clientDisplayName}
            </Link>
          ) : (
            (clientDisplayName ?? "Non renseigné")
          )}
        </span>
        {leadName ? (
          <>
            {" "}
            · <span className="text-white">{leadName}</span>
          </>
        ) : null}
        {procedureHint ? <> · {procedureHint}</> : null}
      </p>
      {organizationId && organizationDisplayName ? (
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">
          Structure :{" "}
          <Link
            href={`/portal/tools/contracts/org/${encodeURIComponent(organizationId)}`}
            className="scorp-link"
          >
            {organizationDisplayName}
          </Link>
        </p>
      ) : null}

      {staff ? (
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          <Link
            href={`/portal/code?pinMatter=${matterId}&work=seven-code-penal-crimes-et-peines`}
            className="text-[var(--scorp-gold)] hover:underline"
          >
            Bibliothèque · épingler
          </Link>
          <Link href="/portal/matters" className="text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]">
            Liste des dossiers
          </Link>
          {ledgerAccess && ledgerGateOpen ? (
            <Link
              href={`/ledger?matterId=${matterId}`}
              className="text-[var(--scorp-gold)] hover:underline"
            >
              Registre
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** @deprecated Utiliser MatterIdentityBannerSticky + MatterMetaForm */
export function MatterIdentityBanner(props: MatterIdentityBannerProps) {
  return <MatterIdentityBannerSticky {...props} />;
}