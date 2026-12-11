import Link from "next/link";
import { LedgerSubRosaLatch } from "@/components/portal/ledger/LedgerSubRosaLatch";
import { facadePortalLegalActs } from "@/content/facade";
import { codePortalHref } from "@/lib/legal/legal-corpus";
import { matterOriginLabel, matterStatusLabel } from "@/lib/matter-labels";
import { MatterIdentityEdit } from "@/components/portal/matters/MatterIdentityEdit";
import type { MatterOrigin, MatterStatus } from "@khalandras/db-scorp";

export type MatterIdentityBannerProps = {
  matterId: string;
  legalCorpusKey: string;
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
  waitingReplyCount?: number;
};

function deadlineUrgencyClass(nextDeadlineAt: Date | null | undefined): string {
  if (!nextDeadlineAt) return "text-[var(--scorp-muted)]";
  const ms = new Date(nextDeadlineAt).getTime() - Date.now();
  if (ms < 0) return "text-red-400";
  if (ms < 7 * 24 * 60 * 60 * 1000) return "text-amber-400";
  return "text-[var(--scorp-muted)]";
}

export function MatterIdentityBannerSticky(props: MatterIdentityBannerProps) {
  const {
    matterId,
    legalCorpusKey,
    number,
    title,
    titleLocked = false,
    origin,
    status,
    canEditNumber = false,
    procedureHint,
    nextDeadlineAt,
    clientRecordId,
    clientDisplayName,
    organizationId,
    organizationDisplayName,
    leadName,
    staff,
    ledgerAccess = false,
    ledgerGateOpen = false,
    waitingReplyCount = 0,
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

      {nextDeadlineAt ? (
        <p className={`mt-2 text-xs ${deadlineUrgencyClass(nextDeadlineAt)}`}>
          Prochaine échéance : {new Date(nextDeadlineAt).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      ) : null}
      {waitingReplyCount > 0 ? (
        <p className="mt-1 font-portal-mono text-[10px] text-[var(--scorp-gold)]">
          {waitingReplyCount} échange{waitingReplyCount > 1 ? "s" : ""} en attente de réponse
        </p>
      ) : null}

      {staff ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
          <Link
            href={codePortalHref({
              corpusKey: legalCorpusKey,
              pinMatter: matterId,
              work: "seven-code-penal-crimes-et-peines",
            })}
            className="text-[var(--scorp-gold)] hover:underline"
          >
            Bibliothèque · épingler
          </Link>
          <Link href="/portal/matters" className="text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]">
            Liste des dossiers
          </Link>
          <Link
            href={`/portal/tools/legal-acts/new?matterId=${encodeURIComponent(matterId)}`}
            className="font-portal-mono rounded border border-[var(--scorp-border)] px-2 py-1 text-[10px] uppercase tracking-wider text-[var(--scorp-gold)] hover:border-[var(--scorp-gold)]"
          >
            + {facadePortalLegalActs.matterWriteAct}
          </Link>
          {ledgerAccess && !ledgerGateOpen ? <LedgerSubRosaLatch /> : null}
          {ledgerAccess && ledgerGateOpen ? (
            <>
              <Link
                href={`/ledger?matterId=${matterId}`}
                className="text-[var(--scorp-gold)] hover:underline"
              >
                Registre
              </Link>
              <Link
                href={`/ledger?matterId=${matterId}`}
                className="font-portal-mono rounded border border-[var(--scorp-gold)] px-2 py-1 text-[10px] uppercase tracking-wider text-[var(--scorp-gold)] hover:bg-[color-mix(in_srgb,var(--scorp-gold)_12%,transparent)]"
              >
                Cortex neural
              </Link>
            </>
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