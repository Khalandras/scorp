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
import { matterPortalCardSpan } from "@/lib/matter-portal-card-span";
import { loadPortalCockpitMetrics } from "@/lib/portal/cockpit-metrics";
import { requireUser, hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";

export default async function PortalHome() {
  const { session, user } = await requireUser();
  const cockpitMetrics = await loadPortalCockpitMetrics(user);
  const name = resolveDisplayName(user, session);
  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);
  const matterSpan = hasMinRole(user.siteRole, SiteRole.CLIENT)
    ? await matterPortalCardSpan(user)
    : 0;
  let stagger = 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <ZoneEntryFade>
        <p className="portal-signal-label">{facadeLabels.internalSpace}</p>
        <h1 className="font-display mt-2 text-3xl text-white">Bienvenue, {name}</h1>
        <p className="mt-2 text-sm text-[var(--scorp-muted)]">{facadePortal.welcomeSuffix}</p>
      </ZoneEntryFade>
      <PortalPriorityAlerts metrics={cockpitMetrics} />
      {user.siteRole === SiteRole.VISITOR && (
        <VisitorStamp href="/onboarding" linkLabel="Compléter votre demande">
          {facadePortal.visitorBanner}
        </VisitorStamp>
      )}
      <PortalGridReveal className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                  text="Bibliothèque juridique Seven WL (éditions Legacy et Thomas)."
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
