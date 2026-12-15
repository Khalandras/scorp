import Link from "next/link";
import { notFound } from "next/navigation";
import { linkClientToUser, updateClientRecord } from "@/app/actions";
import { MatterListRow } from "@/components/portal/matters/MatterListRow";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import {
  assertClientRecordAccess,
  canManageAssignments,
  canViewAllMatters,
} from "@/lib/matter-access";
import { requireMinRole, requireUser } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { EmployerOrgForm } from "@/components/portal/contracts/EmployerOrgForm";
import { listSectors } from "@/lib/contracts/grille";
import { loadCompensationPoliciesFile } from "@/lib/contracts/content-loader";
import { ContractsNewButton } from "@/components/portal/contracts/ContractsNewButton";
import { InboxThreadPanel } from "@/components/portal/inbox/InboxThreadPanel";
import { EmployerOrgSignatureUpload } from "@/components/portal/contracts/EmployerOrgSignatureUpload";
import { canEditEmployerOrg } from "@/lib/contracts/org-access";
import { PortalInviteStaffPanel } from "@/components/portal/PortalInviteStaffPanel";
import { ClientUserSuggestField } from "@/components/portal/clients/ClientUserSuggestField";
import { VaultDrawer } from "@/components/portal/VaultDrawer";
import { RelationMapPanel } from "@/components/portal/RelationMapPanel";
import { CrmActivityFeed } from "@/components/portal/crm/CrmActivityFeed";
import { QuickInteractionBar } from "@/components/portal/crm/QuickInteractionBar";
import { LedgerSubRosaLatch } from "@/components/portal/ledger/LedgerSubRosaLatch";
import { hasLedgerGateCookie } from "@/lib/ledger-gate";
import { listCrmInteractionLogs } from "@/lib/portal/crm-interactions";

export default async function ClientRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  const staffLedger = user.ledgerAccess && canViewAllMatters(user);
  const ledgerGateOpen = staffLedger ? await hasLedgerGateCookie() : false;
  const { id } = await params;
  await assertClientRecordAccess(user, id);

  const record = await scorpDb.clientRecord.findUnique({
    where: { id },
    include: {
      linkedUser: { include: { profile: true } },
      matters: {
        orderBy: { updatedAt: "desc" },
        include: {
          clientRecord: { select: { displayName: true } },
          assignments: {
            select: {
              id: true,
              role: true,
              userId: true,
              user: {
                select: { discordUsername: true, profile: { select: { displayName: true } } },
              },
            },
          },
        },
      },
    },
  });

  if (!record) notFound();

  const crmLogs = await listCrmInteractionLogs({ clientRecordId: id, take: 12 });
  const crmLogRows = crmLogs.map((l) => ({
    id: l.id,
    kind: l.kind,
    summary: l.summary,
    createdAt: l.createdAt.toISOString(),
    authorName: l.author.profile?.displayName ?? l.author.discordUsername ?? "Cabinet",
  }));

  const employerOrgs = await scorpDb.employerOrganization.findMany({
    where: { clientRecordId: id, status: "ACTIVE" },
    orderBy: { displayName: "asc" },
    select: {
      id: true,
      displayName: true,
      legalName: true,
      defaultSectorId: true,
      ownerUserId: true,
      createdByUserId: true,
      representativeSignatureStorageKey: true,
    },
  });

  const employeeContracts = record.linkedUserId
    ? await scorpDb.employmentContract.findMany({
        where: { ownerUserId: record.linkedUserId, status: "FINAL" },
        orderBy: { updatedAt: "desc" },
        take: 15,
        select: {
          id: true,
          updatedAt: true,
          payloadJson: true,
        },
      })
    : [];
  const sectors = listSectors().map((s) => ({ id: s.id, labelFr: s.labelFr }));
  const defaultPolicyBySector = loadCompensationPoliciesFile().defaultPolicyBySector;

  const visibleMatters = canViewAllMatters(user)
    ? record.matters
    : record.matters.filter((m) => m.assignments.some((a) => a.userId === user.id));

  return (
    <PortalPageFrame title={record.displayName} kicker="Fiche personne">
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--portal-border)] pb-3 text-xs">
        <Link
          href={`/portal/matters?q=${encodeURIComponent(record.displayName)}`}
          className="scorp-link"
        >
          Retour aux affaires
        </Link>
        {staffLedger && !ledgerGateOpen ? <LedgerSubRosaLatch /> : null}
        {staffLedger && ledgerGateOpen ? (
          <Link
            href={`/ledger?q=${encodeURIComponent(record.displayName)}`}
            className="font-mono text-[11px] text-zinc-600 transition-colors hover:text-amber-400/80"
          >
            SR · {record.displayName}
          </Link>
        ) : null}
      </div>
      <QuickInteractionBar clientRecordId={id} initialLogs={crmLogRows} />
      <div className="mt-4 portal-card p-4">
        <h2 className="text-sm font-medium text-[var(--scorp-gold)]">Activité CRM</h2>
        <div className="mt-3">
          <CrmActivityFeed logs={crmLogRows} />
        </div>
      </div>
      <form
        action={updateClientRecord.bind(null, id)}
        className="portal-card mt-4 grid gap-3 p-4 text-sm md:grid-cols-2"
      >
        <label className="block">
          <span className="text-xs text-[var(--scorp-muted)]">Nom affiché</span>
          <input name="displayName" defaultValue={record.displayName} className="mt-1 w-full" required />
        </label>
        <label className="block">
          <span className="text-xs text-[var(--scorp-muted)]">Téléphone professionnel</span>
          <input name="phoneRp" defaultValue={record.phoneRp ?? ""} className="mt-1 w-full" />
        </label>
        {canViewAllMatters(user) ? (
          <label className="block md:col-span-2">
            <span className="text-xs text-[var(--scorp-muted)]">Notes cabinet</span>
            <textarea name="notes" rows={3} defaultValue={record.notes ?? ""} className="mt-1 w-full" />
          </label>
        ) : null}
        {canViewAllMatters(user) ? (
          <label className="block md:col-span-2">
            <span className="text-xs text-[var(--scorp-muted)]">Discord dossé (ID numérique, auto-accreditation)</span>
            <input
              name="portalDiscordId"
              defaultValue={record.portalDiscordId ?? ""}
              className="mt-1 w-full font-mono text-xs md:max-w-md"
              placeholder="ex. 123456789012345678"
            />
          </label>
        ) : null}
        <div className="md:col-span-2">
          <button type="submit" className="text-xs scorp-link">
            Enregistrer la fiche
          </button>
        </div>
      </form>

      {canViewAllMatters(user) ? <PortalInviteStaffPanel kind="CLIENT_RECORD" clientRecordId={id} /> : null}

      {record.linkedUser ? (
        <p className="mt-4 text-sm text-[var(--scorp-muted)]">
          Compte portail :{" "}
          <span className="text-white">
            {record.linkedUser.profile?.displayName ?? record.linkedUser.discordUsername}
          </span>
        </p>
      ) : canManageAssignments(user) ? (
        <form action={linkClientToUser.bind(null, id)} className="portal-card mt-4 flex flex-wrap items-end gap-2 p-4 text-sm">
          <ClientUserSuggestField name="linkedUserId" />
          <button type="submit" className="rounded bg-[var(--scorp-gold)] px-3 py-1 text-xs text-black">
            Lier au portail
          </button>
        </form>
      ) : null}

      {employeeContracts.length > 0 ? (
        <section className="mt-6 portal-card p-4">
          <h2 className="text-sm font-medium text-white">Contrats de travail (salarié)</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {employeeContracts.map((c) => {
              const payload = c.payloadJson as { employee?: { fullName?: string }; contract?: { jobTitle?: string } };
              const job = payload?.contract?.jobTitle ?? "CDI";
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[var(--scorp-muted)]">
                    {job}
                    {c.updatedAt ? ` · ${c.updatedAt.toLocaleDateString("fr-FR")}` : ""}
                  </span>
                  <Link href={`/portal/tools/contracts/${c.id}`} className="scorp-link text-xs">
                    Ouvrir
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={`/portal/matters/new?mode=standard&type=CONSEIL&clientRecordId=${encodeURIComponent(id)}&title=${encodeURIComponent(`Conseil emploi · ${record.displayName}`)}`}
          className="text-sm scorp-link"
        >
          Nouveau dossier conseil (emploi)
        </Link>
      </div>

      <section className="mt-4">
        <h2 className="text-lg text-[var(--scorp-gold)]">Structures employeur</h2>
        <p className="text-xs text-[var(--scorp-muted)] mt-1">
          Entreprises pour lesquelles le cabinet prépare des contrats de travail.
        </p>
        <ul className="portal-card mt-4 divide-y divide-white/10">
          {employerOrgs.length === 0 && (
            <li className="p-4 text-sm text-[var(--scorp-muted)]">Aucune structure liée à ce dossier.</li>
          )}
          {employerOrgs.map((o) => (
            <li key={o.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-white font-medium">{o.displayName}</p>
                <p className="text-xs text-[var(--scorp-muted)]">
                  {o.defaultSectorId}
                  {o.ownerUserId ? " · patron assigné" : " · patron à assigner"}
                </p>
              </div>
              <Link
                href={`/portal/tools/contracts/org/${encodeURIComponent(o.id)}`}
                className="scorp-btn-primary scorp-focus-ring px-3 py-1.5 text-xs"
              >
                Dossier contrats
              </Link>
              <ContractsNewButton organizationId={o.id} label="CDI" />
              {canEditEmployerOrg(user, o) && (
                <EmployerOrgSignatureUpload
                  orgId={o.id}
                  hasSignature={Boolean(o.representativeSignatureStorageKey)}
                />
              )}
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <EmployerOrgForm
            sectors={sectors}
            staff
            defaultPolicyBySector={defaultPolicyBySector}
            clientRecordId={id}
            defaultSkipPatron
          />
        </div>
      </section>

      <div className="mt-6 flex items-center justify-between gap-4">
        <h2 className="text-lg text-[var(--scorp-gold)]">Dossiers</h2>
        <Link
          href={`/portal/matters/new?mode=standard`}
          className="text-xs scorp-link"
        >
          Nouveau dossier
        </Link>
      </div>
      <ul className="mt-4 space-y-3">
        {visibleMatters.map((m) => (
          <MatterListRow key={m.id} matter={m} />
        ))}
      </ul>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <VaultDrawer parentType="CLIENT_RECORD" parentId={id} />
        <RelationMapPanel clientRecordId={id} />
      </div>

      <div className="mt-4">
        <InboxThreadPanel clientRecordId={record.id} title="Échanges liés au client" />
      </div>

    </PortalPageFrame>
  );
}
