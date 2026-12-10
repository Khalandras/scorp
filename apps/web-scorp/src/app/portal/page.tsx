import { ZoneEntryFade } from "@/components/ui/ZoneEntryFade";
import { PortalCard } from "@/components/portal/PortalCard";
import { MatterScopePortalCards } from "@/components/portal/matters/MatterScopePortalCards";
import { PortalGridReveal } from "@/components/portal/PortalGridReveal";
import { VisitorStamp } from "@/components/portal/VisitorStamp";
import {
  facadeLabels,
  facadePortal,
  facadePortalCommisBordereau,
  facadePortalContracts,
} from "@/content/facade";
import { sentencePortalTeaser } from "@/content/facade-sentence";
import { canViewAllMatters } from "@/lib/matter-access";
import { resolveDisplayName } from "@/lib/scorp-user-presentation";
import { PortalPriorityAlerts } from "@/components/portal/PortalPriorityAlerts";
import { PortalCockpitMetricsBar } from "@/components/portal/PortalCockpitMetricsBar";
import { PortalClientHomeBanner } from "@/components/portal/PortalClientHomeBanner";
import { matterPortalCardSpan } from "@/lib/matter-portal-card-span";
import { loadPortalCockpitMetrics } from "@/lib/portal/cockpit-metrics";
import { canReviewAccountClaimsAsCabinet } from "@/lib/portal/claim-review-access";
import { PatronBriefing } from "@/components/portal/PatronBriefing";
import { loadPatronBriefing } from "@/lib/portal/load-patron-briefing";
import { PocketTerminalCard } from "@/components/portal/PocketTerminalCard";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { requireUser, hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function PortalHome() {
  const { session, user } = await requireUser();
  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);
  const cockpitMetrics = await loadPortalCockpitMetrics(user);
  const accountClaimsHref = canReviewAccountClaimsAsCabinet(user) ? "/portal/reviews/claims" : null;
  const showPatronBriefing =
    staff && (hasMinRole(user.siteRole, SiteRole.MANAGER) || user.isCeo);
  const patronBriefing = showPatronBriefing ? await loadPatronBriefing() : null;
  const name = resolveDisplayName(user, session);
  const matterSpan = hasMinRole(user.siteRole, SiteRole.CLIENT)
    ? await matterPortalCardSpan(user)
    : 0;
  let stagger = 0;

  const clientBlocks = !staff && hasMinRole(user.siteRole, SiteRole.CLIENT)
    ? await (async () => {
        const orgContext = await loadClientOrgContext(user.id);
        const matters = await scorpDb.matter.findMany({
          where: buildMatterListWhere(user, {}, orgContext),
          take: 3,
          orderBy: { updatedAt: "desc" },
          select: { id: true, number: true, title: true },
        });
        return matters.map((m) => ({
          title: m.number,
          text: m.title,
          href: `/portal/matters/${m.id}`,
          label: "Ouvrir le dossier",
        }));
      })()
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <ZoneEntryFade>
        <p className="portal-signal-label">{facadeLabels.internalSpace}</p>
        <h1 className="font-display mt-2 text-3xl text-white">Bienvenue, {name}</h1>
        <p className="mt-2 text-sm text-[var(--scorp-muted)]">{facadePortal.welcomeSuffix}</p>
      </ZoneEntryFade>
      <PortalPriorityAlerts metrics={cockpitMetrics} />
      {staff ? (
        <PortalCockpitMetricsBar metrics={cockpitMetrics} accountClaimsHref={accountClaimsHref} />
      ) : null}
      {patronBriefing ? <PatronBriefing data={patronBriefing} /> : null}
      {!staff ? <PortalClientHomeBanner blocks={clientBlocks} /> : null}
      {!staff && clientBlocks[0] ? (
        <PocketTerminalCard matterHref={clientBlocks[0].href} matterLabel={clientBlocks[0].title} />
      ) : !staff ? (
        <PocketTerminalCard />
      ) : null}
      {user.siteRole === SiteRole.VISITOR && (
        <VisitorStamp href="/onboarding" linkLabel="Compléter votre demande">
          {facadePortal.visitorBanner}
        </VisitorStamp>
      )}
      <PortalGridReveal className="mt-5 grid grid-flow-row-dense gap-3 md:grid-cols-2 lg:grid-cols-3">
        <PortalCard
          href="/portal/compte"
          title={facadePortal.accountCardTitle}
          text={facadePortal.accountCardText}
          tool="account"
          staggerIndex={stagger++}
        />
        {hasMinRole(user.siteRole, SiteRole.CLIENT) &&
          (() => {
            const codeStagger = stagger++;
            const mattersStagger = stagger;
            stagger += matterSpan;
            const contractsStagger = stagger++;
            return (
              <>
                <PortalCard
                  href="/portal/code"
                  title="Code pénal"
                  text="Bibliothèque des codes de San Andreas (éditions cabinet)."
                  tool="code"
                  staggerIndex={codeStagger}
                />
                <MatterScopePortalCards user={user} staggerStart={mattersStagger} />
                <PortalCard
                  href="/portal/tools/contracts"
                  title={facadePortalContracts.cardTitle}
                  text={facadePortalContracts.cardText}
                  tool="contracts"
                  staggerIndex={contractsStagger}
                />
              </>
            );
          })()}
        {staff && (
          <PortalCard
            href="/portal/agenda"
            title="Agenda"
            text="Tâches, échéances affaires et mandats sur 14 jours."
            tool="matters"
            staggerIndex={stagger++}
          />
        )}
        {staff && (
          <PortalCard
            href="/portal/tools/sentence"
            title="Calculateur de peine"
            text={sentencePortalTeaser}
            tool="sentence"
            staggerIndex={stagger++}
          />
        )}
        {canViewAllMatters(user) && (
          <PortalCard
            href="/portal/tools/commis-bordereau"
            title={facadePortalCommisBordereau.cardTitle}
            text={facadePortalCommisBordereau.cardText}
            tool="matters"
            staggerIndex={stagger++}
          />
        )}
        {user.khandralasModerator && (
          <PortalCard
            href="/admin"
            title="Administration"
            text="Validation des accès Khalandras."
            tool="admin"
            staggerIndex={stagger++}
          />
        )}
      </PortalGridReveal>
    </div>
  );
}
