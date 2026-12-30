import Link from "next/link";
import { facadeAccount } from "@/content/facade";
import { SiteRole } from "@khalandras/db-scorp";

export function PortalCompteAccessCard({
  roleLabel,
  loginUsername,
  accessNote,
  patronPending,
  siteRole,
}: {
  roleLabel: string;
  loginUsername: string | null;
  accessNote: string | null;
  patronPending: boolean;
  siteRole: SiteRole;
}) {
  return (
    <section className="portal-card portal-compte-access p-4">
      <h2 className="font-display text-base text-white">{facadeAccount.accessTitle}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <dt className="text-[var(--scorp-muted)]">Rôle</dt>
          <dd className="mt-0.5 font-medium text-[var(--scorp-text)]">{roleLabel}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Matricule cabinet</dt>
          <dd className="mt-0.5 font-medium text-[var(--scorp-text)]">{loginUsername ?? "—"}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[var(--scorp-muted)]">Statut</dt>
          <dd className="mt-0.5 text-[var(--scorp-text)]">
            {patronPending ? facadeAccount.patronPending : accessNote ?? "Compte actif sur le portail."}
          </dd>
        </div>
      </dl>
      {siteRole === SiteRole.VISITOR ? (
        <Link href="/onboarding" className="scorp-link mt-3 inline-block text-xs">
          {facadeAccount.onboardingLink}
        </Link>
      ) : null}
    </section>
  );
}