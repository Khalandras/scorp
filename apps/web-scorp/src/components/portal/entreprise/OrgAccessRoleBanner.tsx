import { facadeOnboarding } from "@/content/facade";
import { getOrgAccessSummary, grantsForOrgRole } from "@/lib/org/grants";
import type { OrgRole } from "@khalandras/db-scorp";

const ROLE_LABELS: Record<string, string> = {
  CEO: facadeOnboarding.orgRoleCeo,
  CO_OWNER: facadeOnboarding.orgRoleCoOwner,
  MANAGER: facadeOnboarding.orgRoleManager,
  EMPLOYEE: "Membre",
};

const BADGE_LABELS: Record<string, string> = {
  mandats_lecture: facadeOnboarding.orgAccessBadgeMandatsLecture,
  mandats_gestion: facadeOnboarding.orgAccessBadgeMandatsGestion,
  cdi_lecture: facadeOnboarding.orgAccessBadgeCdi,
  cdi_gestion: facadeOnboarding.orgAccessBadgeCdi,
  cdi_finalisation: facadeOnboarding.orgAccessBadgeCdiFinalisation,
  b2b_signature: facadeOnboarding.orgAccessBadgeB2b,
  affaires_org: facadeOnboarding.orgAccessBadgeAffaires,
  gouvernance_membres: facadeOnboarding.orgAccessBadgeGouvernance,
  fiche_structure: facadeOnboarding.orgAccessBadgeFiche,
};

export function OrgAccessRoleBanner({
  orgRole,
  status,
  userId,
  ownerUserId,
}: {
  orgRole: OrgRole;
  status: string;
  userId: string;
  ownerUserId: string | null;
}) {
  const summary = getOrgAccessSummary({
    orgRole,
    status,
    grants: grantsForOrgRole(orgRole),
    userId,
    ownerUserId,
  });

  const roleLabel = summary.isPatronTitulaire
    ? "Patron titulaire"
    : ROLE_LABELS[orgRole] ?? orgRole;

  return (
    <section className="portal-card mt-6 p-4">
      <p className="text-sm text-white">
        Votre rôle sur cette structure : <span className="text-[var(--scorp-gold)]">{roleLabel}</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--scorp-muted)]">
        {summary.badges.map((b) => (
          <li key={b} className="rounded border border-white/15 px-2 py-1 text-white/90">
            {BADGE_LABELS[b] ?? b}
          </li>
        ))}
      </ul>
    </section>
  );
}