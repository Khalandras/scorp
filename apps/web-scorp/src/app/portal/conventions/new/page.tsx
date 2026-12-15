import Link from "next/link";
import { redirect } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { B2bAgreementFormBuilder } from "@/components/portal/b2b/B2bAgreementFormBuilder";
import { B2bConventionIntroBanner } from "@/components/portal/b2b/B2bConventionIntroBanner";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";
import { safeListSectorsForB2b } from "@/lib/b2b/safe-list-sectors-for-b2b";
import { facadePortalB2b } from "@/content/facade";

export default async function NewConventionPage({
  searchParams,
}: {
  searchParams: Promise<{ authorOrgId?: string }>;
}) {
  const { user } = await requireContractsPortalUser();
  const { authorOrgId } = await searchParams;
  if (!authorOrgId?.trim()) redirect("/portal/conventions");

  const orgCheck = await assertEngagementOrganization(user, authorOrgId.trim());
  if (!orgCheck.ok) {
    return (
      <PortalPageFrame title={facadePortalB2b.newPageTitle} kicker={facadePortalB2b.listKicker}>
        <div className="portal-card p-4 text-sm text-[var(--scorp-muted)]">
          <p>
            {orgCheck.code === "forbidden"
              ? facadePortalB2b.conventionsOwnerOnly
              : "Structure introuvable ou inactive."}
          </p>
          <Link href="/portal/conventions" className="mt-4 inline-block scorp-link text-sm">
            Retour aux conventions
          </Link>
        </div>
      </PortalPageFrame>
    );
  }

  const sectors = safeListSectorsForB2b();
  const orgName =
    (orgCheck.org.legalName || orgCheck.org.displayName || "Structure").trim() || "Structure";

  return (
    <PortalPageFrame title={facadePortalB2b.newPageTitle} kicker={facadePortalB2b.listKicker}>
      <B2bConventionIntroBanner authorOrgName={orgName} />
      {sectors.length === 0 ? (
        <div className="portal-card border border-amber-900/40 bg-amber-950/20 p-4 text-sm text-amber-100/90">
          <p>Impossible de charger les secteurs d&apos;activité (grille indisponible).</p>
          <p className="mt-2 text-xs text-[var(--scorp-muted)]">
            Réessayez plus tard ou contactez le cabinet. Les conventions inter-structures nécessitent cette
            configuration.
          </p>
          <Link href="/portal/conventions" className="mt-4 inline-block text-xs scorp-link">
            Retour aux conventions
          </Link>
        </div>
      ) : (
        <B2bAgreementFormBuilder
          authorOrgId={orgCheck.org.id}
          authorOrgName={orgName}
          authorDefaultSectorId={orgCheck.org.defaultSectorId}
          sectors={sectors}
        />
      )}
    </PortalPageFrame>
  );
}