import { PortalCard } from "@/components/portal/PortalCard";
import { MatterScopePortalCards } from "@/components/portal/matters/MatterScopePortalCards";
import { PortalHomeToolGrid } from "@/components/portal/PortalHomeToolGrid";
import { VisitorStamp } from "@/components/portal/VisitorStamp";
import {
  facadeClientActs,
  facadePortal,
  facadePortalB2b,
  facadePortalCommisBordereau,
  facadePortalContracts,
  facadePortalLegalActs,
} from "@/content/facade";
import { sentencePortalTeaser } from "@/content/facade-sentence";
import { canViewAllMatters } from "@/lib/matter-access";
import { hasEmployerPortalAccess } from "@/lib/portal-employer-access";
import { resolveDisplayName } from "@/lib/scorp-user-presentation";
import { matterPortalCardSpan } from "@/lib/matter-portal-card-span";
import { requireUser, hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";

export async function PortalHomeView() {
  const { session, user } = await requireUser();
  const name = resolveDisplayName(user, session);
  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);
  const employerPortalAccess = await hasEmployerPortalAccess(user);
  const matterSpan = hasMinRole(user.siteRole, SiteRole.CLIENT)
    ? await matterPortalCardSpan(user)
    : 0;
  let stagger = 0;

  return (
    <div className="w-full pb-fib-3 pt-0 md:pb-fib-4">
      <h1 className="sr-only">Accueil portail, bienvenue {name}</h1>
      {user.siteRole === SiteRole.VISITOR && (
        <VisitorStamp href="/onboarding" linkLabel="Compléter votre demande">
          {facadePortal.visitorBanner}
        </VisitorStamp>
      )}
      <PortalHomeToolGrid>
        {user.siteRole === SiteRole.VISITOR ? (
          <PortalCard
            href="/portal/compte"
            title={facadePortal.visitorPendingCardTitle}
            text={facadePortal.visitorPendingCardText}
            tool="account"
            staggerIndex={stagger++}
          />
        ) : null}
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
            return (
              <>
                <PortalCard
                  href="/portal/code"
                  title="Code pénal"
                  text="Bibliothèque juridique San Andreas (2021)."
                  tool="code"
                  staggerIndex={codeStagger}
                />
                <MatterScopePortalCards user={user} staggerStart={mattersStagger} />
              </>
            );
          })()}
        {user.siteRole === SiteRole.CLIENT ? (
          <PortalCard
            href="/portal/actes"
            title={facadeClientActs.navLabel}
            text={facadeClientActs.homeTeaser}
            tool="legalActs"
            staggerIndex={stagger++}
          />
        ) : null}
        {employerPortalAccess ? (
          <PortalCard
            href="/portal/tools/contracts"
            title={facadePortalContracts.cardTitle}
            text={facadePortalContracts.cardText}
            tool="contracts"
            staggerIndex={stagger++}
          />
        ) : null}
        {(staff || employerPortalAccess) && (
          <PortalCard
            href="/portal/conventions"
            title="Conventions B2B"
            text={facadePortalB2b.listLead.slice(0, 120) + "…"}
            tool="conventions"
            staggerIndex={stagger++}
          />
        )}
        {staff && (
          <>
            <PortalCard
              href="/portal/tools/sentence"
              title="Calculateur de peine"
              text={sentencePortalTeaser}
              tool="sentence"
              staggerIndex={stagger++}
            />
            <PortalCard
              href="/portal/tools/legal-acts"
              title={facadePortalLegalActs.navLabel}
              text={facadePortalLegalActs.homeTeaser}
              tool="legalActs"
              staggerIndex={stagger++}
            />
          </>
        )}
        {canViewAllMatters(user) && (
          <PortalCard
            href="/portal/tools/commis-bordereau"
            title={facadePortalCommisBordereau.cardTitle}
            text={facadePortalCommisBordereau.cardText}
            tool="commis"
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
      </PortalHomeToolGrid>
    </div>
  );
}