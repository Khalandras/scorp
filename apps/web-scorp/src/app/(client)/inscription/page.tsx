import Link from "next/link";
import { redirect } from "next/navigation";
import { PortalInviteKind } from "@khalandras/db-scorp";
import { RegisterWithInviteForm } from "@/components/auth/RegisterWithInviteForm";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { SecureAccessPanel } from "@/components/public/SecureAccessPanel";
import { facadeGate, facadeInvitation } from "@/content/facade";
import { resolvePortalInviteByToken } from "@/lib/portal/resolve-portal-invite";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Création de compte · S·CORP.",
};

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const sp = await searchParams;
  const token = sp.token?.trim();
  if (!token) {
    redirect("/login");
  }

  const resolved = await resolvePortalInviteByToken(token);
  if (!resolved.ok) {
    redirect(`/invitation/${encodeURIComponent(token)}`);
  }

  const orgName =
    resolved.invite.employerOrg?.legalName || resolved.invite.employerOrg?.displayName || "";

  let pageTitle: string = facadeInvitation.registerTitle;
  let pageLead: string = facadeInvitation.registerLead;

  if (resolved.invite.kind === PortalInviteKind.EMPLOYER_OWNER && orgName) {
    pageTitle = facadeInvitation.registerTitleEmployer;
    pageLead = facadeInvitation.registerLeadEmployer(orgName);
  } else if (resolved.invite.kind === PortalInviteKind.ORG_B2B_SIGNER && orgName) {
    pageTitle = facadeInvitation.registerTitleB2bSigner;
    pageLead = facadeInvitation.registerLeadB2bSigner(orgName);
  }

  return (
    <>
      <PublicPageHeader
        kicker={facadeGate.secureChannelLabel}
        title={pageTitle}
        description={pageLead}
        className="lg:hidden"
        hud
        breadcrumb="login"
      />
      <div className="mx-auto max-w-lg px-4 py-10 md:py-16">
        <SecureAccessPanel channelLabel={facadeGate.secureChannelLabel}>
          <RegisterWithInviteForm
            inviteToken={token}
            labels={{
              loginUsername: facadeInvitation.fieldUsername,
              loginUsernameHint: facadeInvitation.fieldUsernameHint,
              password: facadeInvitation.fieldPassword,
              passwordConfirm: facadeInvitation.fieldPasswordConfirm,
              displayName: facadeInvitation.fieldDisplayName,
              submit: facadeInvitation.registerSubmit,
            }}
          />
          <p className="mt-6 text-xs text-[var(--scorp-muted)]">
            <Link href={`/invitation/${encodeURIComponent(token)}`} className="scorp-link">
              ← Retour à l&apos;invitation
            </Link>
          </p>
        </SecureAccessPanel>
      </div>
    </>
  );
}