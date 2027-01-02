import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MatterEvaluationsSection } from "@/components/portal/matters/MatterEvaluationsSection";
import { MatterIdentityBannerSticky } from "@/components/portal/matters/MatterIdentityBanner";
import { MatterMetaForm } from "@/components/portal/matters/MatterMetaForm";
import { MatterLedgerLinkSection } from "@/components/portal/matters/MatterLedgerLinkSection";
import { MatterOverviewSection } from "@/components/portal/matters/MatterOverviewSection";
import { MatterPinsSection } from "@/components/portal/matters/MatterPinsSection";
import { MatterLegalPanel } from "@/components/portal/matters/MatterLegalPanel";
import { MatterPoliceReportSection } from "@/components/portal/matters/MatterPoliceReportSection";
import { MatterSentenceFormSection } from "@/components/portal/matters/MatterSentenceFormSection";
import { listCorpora, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { loadSentenceCorpus } from "@/lib/legal/seven-sentence/load-corpus";
import { MatterTeamPanel } from "@/components/portal/matters/MatterTeamPanel";
import { MatterDeleteSection } from "@/components/portal/matters/MatterDeleteSection";
import { InboxThreadPanel } from "@/components/portal/inbox/InboxThreadPanel";
import { MatterWorkspace } from "@/components/portal/matters/MatterWorkspace";
import { MatterPenalMatrixPanel } from "@/components/portal/matters/MatterPenalMatrixPanel";
import { MatterTimeSessionPanel } from "@/components/portal/matters/MatterTimeSessionPanel";
import { MatterTaskPanel } from "@/components/portal/matters/MatterTaskPanel";
import { MatterInternalNotePanel } from "@/components/portal/matters/MatterInternalNotePanel";
import { MatterParticipantsPanel } from "@/components/portal/matters/MatterParticipantsPanel";
import { MatterActorsBar } from "@/components/portal/matters/MatterActorsBar";
import { MatterContextActions } from "@/components/portal/matters/MatterContextActions";
import { MatterStatusStepper } from "@/components/portal/matters/MatterStatusStepper";
import { MatterPresenceHeartbeat } from "@/components/portal/matters/MatterPresenceHeartbeat";
import { CommisPresencesSection } from "@/components/portal/matters/CommisPresencesSection";
import { MatterEngagementsSection } from "@/components/portal/matters/MatterEngagementsSection";
import { MatterProcedureActsPanel } from "@/components/portal/matters/MatterProcedureActsPanel";
import {
  assertMatterAccess,
  canManageAssignments,
  canViewAllMatters,
  isStaffMatterUser,
} from "@/lib/matter-access";
import { listMatterStaffOptions } from "@/lib/matter-staff";
import { hasLedgerGateCookie } from "@/lib/ledger-gate";
import { requireUser, hasMinRole } from "@/lib/session";
import { PortalInviteStaffPanel } from "@/components/portal/PortalInviteStaffPanel";
import { inboxListWhere } from "@/lib/inbox/inbox-access";
import { AssignmentRole, MatterOrigin, MatterStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function MatterDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ presence?: string; tab?: string }>;
}) {
  const { user } = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const highlightPresence = sp.presence === "1";
  await assertMatterAccess(user, id);

  const matter = await scorpDb.matter.findUnique({
    where: { id },
    include: {
      clientRecord: true,
      organization: { select: { id: true, displayName: true } },
      assignments: {
        include: {
          user: { include: { profile: true } },
        },
      },
      reports: { include: { analysis: true, attachments: { orderBy: { sortOrder: "asc" } } } },
      evaluations: true,
      events: { orderBy: { occurredAt: "asc" } },
      pins: { include: { legalArticle: true } },
    },
  });
  if (!matter) notFound();

  const staff = isStaffMatterUser(user);
  const lead = matter.assignments.find((a) => a.role === AssignmentRole.LEAD);
  const leadName = lead
    ? lead.user.profile?.displayName ?? lead.user.discordUsername
    : null;
  const staffOptions = staff ? await listMatterStaffOptions() : [];
  const legalCorpusKey = resolveCorpusKey({ matterCorpus: matter.legalCorpusKey });
  const corpora = listCorpora();
  const sentenceCorpusVersion = staff ? loadSentenceCorpus(legalCorpusKey).version : "";

  const lastReport = matter.reports[matter.reports.length - 1] ?? null;
  const analysisStructured = lastReport?.analysis?.structured as
    | {
        suggestedReferences?: string[];
        charges?: { label: string; ref?: string }[];
      }
    | undefined;
  const canPublish = hasMinRole(user.siteRole, SiteRole.MANAGER);

  const isCommis = matter.origin === MatterOrigin.COMMIS_OFFICE;
  const canSeeBordereau = canViewAllMatters(user);
  const ledgerGateOpen = staff && user.ledgerAccess ? await hasLedgerGateCookie() : false;

  const inboxBase = await inboxListWhere(user);
  const waitingInboxStatus = staff ? "WAITING_CABINET" : "WAITING_CLIENT";
  const waitingReplyCount = await scorpDb.inboxThread.count({
    where: {
      AND: [inboxBase, { matterId: id }, { status: waitingInboxStatus }],
    },
  });

  const banner = (
    <>
      <MatterIdentityBannerSticky
        matterId={matter.id}
        legalCorpusKey={legalCorpusKey}
        number={matter.number}
        title={matter.title}
        titleLocked={matter.titleLocked}
        canEditNumber={hasMinRole(user.siteRole, SiteRole.MANAGER)}
        origin={matter.origin}
        status={matter.status}
        procedureHint={matter.procedureHint}
        nextDeadlineAt={matter.status === MatterStatus.CLOSED ? null : matter.nextDeadlineAt}
        clientRecordId={matter.clientRecordId}
        clientDisplayName={matter.clientRecord?.displayName ?? null}
        organizationId={matter.organizationId}
        organizationDisplayName={matter.organization?.displayName ?? null}
        leadName={leadName}
        staff={staff}
        ledgerAccess={user.ledgerAccess}
        ledgerGateOpen={ledgerGateOpen}
        waitingReplyCount={waitingReplyCount}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <MatterStatusStepper status={matter.status} />
        <MatterContextActions matterId={matter.id} number={matter.number} title={matter.title} />
      </div>
      {staff ? (
        <MatterActorsBar
          clientId={matter.clientRecordId}
          clientName={matter.clientRecord?.displayName ?? null}
          actors={matter.assignments.map((a) => ({
            role: a.role,
            userId: a.userId,
            name: a.user.profile?.displayName ?? a.user.discordUsername,
          }))}
        />
      ) : null}
    </>
  );

  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl py-10 text-sm text-[var(--scorp-muted)]">Chargement…</div>}>
      {staff ? <MatterPresenceHeartbeat matterId={matter.id} /> : null}
      <MatterWorkspace
        matterId={matter.id}
        staff={staff}
        showCommisPresencesTab={staff && isCommis}
        waitingReplyCount={waitingReplyCount}
        banner={banner}
        presences={
          isCommis ? (
            <CommisPresencesSection
              matterId={matter.id}
              matterStatus={matter.status}
              matterClosedAt={matter.closedAt?.toISOString() ?? null}
              highlightNew={highlightPresence}
              showBordereauLink={canSeeBordereau}
              staffOptions={staffOptions}
            />
          ) : null
        }
        penal={
          staff ? (
            <div className="space-y-4">
              <MatterTimeSessionPanel matterId={matter.id} />
              <MatterParticipantsPanel matterId={matter.id} clientRecordId={matter.clientRecordId} />
              <MatterPenalMatrixPanel matterId={matter.id} legalCorpusKey={legalCorpusKey} />
              <MatterProcedureActsPanel matterId={matter.id} user={user} compact />
              <MatterTaskPanel matterId={matter.id} />
              <MatterInternalNotePanel matterId={matter.id} />
            </div>
          ) : null
        }
        overview={
          staff ? (
            <div className="space-y-4">
              <MatterTimeSessionPanel matterId={matter.id} />
              <MatterLedgerLinkSection
                matterId={matter.id}
                ledgerAccess={Boolean(user.ledgerAccess)}
                ledgerGateOpen={ledgerGateOpen}
              />
              <PortalInviteStaffPanel kind="MATTER_CLIENT" matterId={matter.id} />
              <MatterOverviewSection
                matterId={matter.id}
                legalCorpusKey={legalCorpusKey}
                nextDeadlineAt={matter.status === MatterStatus.CLOSED ? null : matter.nextDeadlineAt}
                events={matter.events}
                pins={matter.pins}
                lastReportTitle={lastReport?.title ?? null}
                canDeleteTimeline={hasMinRole(user.siteRole, SiteRole.MANAGER)}
              />
              <MatterEngagementsSection matterId={matter.id} user={user} />
              <MatterProcedureActsPanel matterId={matter.id} user={user} />
              <MatterMetaForm
                matterId={matter.id}
                title={matter.title}
                number={matter.number}
                canEditNumber={hasMinRole(user.siteRole, SiteRole.MANAGER)}
                status={matter.status}
                procedureHint={matter.procedureHint}
                nextDeadlineAt={matter.nextDeadlineAt}
                openedAt={matter.openedAt}
                titleLocked={matter.titleLocked}
                factsAt={matter.factsAt}
                legalCorpusKey={matter.legalCorpusKey}
                corpora={corpora}
              />
              {canPublish ? (
                <MatterDeleteSection
                  matterId={matter.id}
                  title={matter.title}
                  summary={`${matter.events.length} événement(s) et ${matter.reports.length} PV seront supprimés avec le dossier.`}
                />
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              <MatterPinsSection
                matterId={matter.id}
                pins={matter.pins}
                legalCorpusKey={legalCorpusKey}
              />
              <MatterEvaluationsSection
                evaluations={matter.evaluations}
                staff={false}
                canPublish={false}
              />
            </div>
          )
        }
        legal={
          staff ? (
            <MatterLegalPanel
              matterId={matter.id}
              legalCorpusKey={legalCorpusKey}
              pins={matter.pins.map((p) => ({
                id: p.id,
                note: p.note,
                legalArticle: {
                  id: p.legalArticle.id,
                  slug: p.legalArticle.slug,
                  reference: p.legalArticle.reference,
                  title: p.legalArticle.title,
                },
              }))}
              suggestedRefs={analysisStructured?.suggestedReferences ?? []}
              charges={analysisStructured?.charges ?? []}
            />
          ) : (
            <MatterPinsSection
              matterId={matter.id}
              pins={matter.pins}
              legalCorpusKey={legalCorpusKey}
            />
          )
        }
        reports={
          staff ? (
            <MatterPoliceReportSection
              matterId={matter.id}
              reports={matter.reports}
              legalCorpusKey={legalCorpusKey}
            />
          ) : (
            <p className="text-sm text-[var(--scorp-muted)]">Accès réservé au cabinet.</p>
          )
        }
        sentence={
          staff ? (
            <div className="space-y-4">
              <MatterSentenceFormSection
                matterId={matter.id}
                corpusVersion={sentenceCorpusVersion}
                legalCorpusKey={legalCorpusKey}
              />
              <MatterEvaluationsSection
                evaluations={matter.evaluations}
                staff
                canPublish={canPublish}
              />
              <MatterLedgerLinkSection
                matterId={matter.id}
                ledgerAccess={Boolean(user.ledgerAccess)}
                ledgerGateOpen={ledgerGateOpen}
              />
            </div>
          ) : (
            <MatterEvaluationsSection evaluations={matter.evaluations} staff={false} canPublish={false} />
          )
        }
        team={
          staff ? (
            <MatterTeamPanel
              matterId={matter.id}
              assignments={matter.assignments}
              staffOptions={staffOptions}
              canManage={canManageAssignments(user)}
            />
          ) : null
        }
        exchanges={
          <InboxThreadPanel
            matterId={matter.id}
            newThreadTitle={`Dossier ${matter.number} · message`}
          />
        }
      />
    </Suspense>
  );
}