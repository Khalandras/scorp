import Link from "next/link";
import { auth } from "@/auth";
import { PortalInviteKind, scorpDb } from "@khalandras/db-scorp";
import {
  inviteKindRequiresCabinetCredentials,
  userHasCabinetCredentials,
} from "@/lib/portal/invite-cabinet-credentials";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { SecureAccessPanel } from "@/components/public/SecureAccessPanel";
import { ScorpDiscordSignInButton } from "@/components/auth/ScorpDiscordSignInButton";
import { InvitationConsumeButton } from "@/components/auth/InvitationConsumeButton";
import { InvitationStepsHint } from "@/components/auth/InvitationStepsHint";
import { facadeGate, facadeInvitation } from "@/content/facade";
import { resolvePortalInviteByToken } from "@/lib/portal/resolve-portal-invite";
import { setPendingInviteCookie } from "@/lib/portal/pending-invite-cookie";

type Props = { params: Promise<{ token: string }> };

export const metadata = {
  robots: { index: false, follow: false },
  title: "Invitation · S·CORP.",
};

export default async function InvitationPage({ params }: Props) {
  const { token } = await params;
  const resolved = await resolvePortalInviteByToken(token);
  if (resolved.ok) {
    await setPendingInviteCookie(token);
  }
  const session = await auth();

  const err =
    !resolved.ok && resolved.reason === "expired"
      ? facadeInvitation.errorExpired
      : !resolved.ok && resolved.reason === "consumed"
        ? facadeInvitation.errorConsumed
        : !resolved.ok
          ? facadeInvitation.errorInvalid
          : null;

  let title: string = facadeInvitation.titleGeneric;
  let detail: string = facadeInvitation.leadGeneric;
  let body: string = facadeInvitation.body;
  let createAccountLabel = facadeInvitation.createAccount;
  let useInviteLabel: string = facadeInvitation.useInviteConnected;
  let steps: readonly string[] | null = null;
  let showDiscordSecondary = true;

  if (resolved.ok) {
    const orgName =
      resolved.invite.employerOrg?.legalName || resolved.invite.employerOrg?.displayName || "";

    if (
      (resolved.invite.kind === PortalInviteKind.EMPLOYER_OWNER ||
        resolved.invite.kind === PortalInviteKind.EMPLOYER_CO_OWNER) &&
      resolved.invite.employerOrg
    ) {
      const coOwner = resolved.invite.kind === PortalInviteKind.EMPLOYER_CO_OWNER;
      title = coOwner ? `Co-patron · ${orgName}` : facadeInvitation.titleEmployerDirigeant(orgName);
      detail = coOwner
        ? `Invitation à rejoindre ${orgName} en tant que co-patron sur le portail S·CORP.`
        : facadeInvitation.leadEmployer;
      body = detail;
      createAccountLabel = facadeInvitation.createAccountEmployer;
      useInviteLabel = coOwner
        ? `Accepter l'invitation co-patron (${orgName})`
        : facadeInvitation.useInviteEmployer(orgName);
      steps = facadeInvitation.stepsEmployer;
      showDiscordSecondary = false;
    } else if (resolved.invite.kind === PortalInviteKind.ORG_B2B_SIGNER && resolved.invite.employerOrg) {
      title = facadeInvitation.titleB2bSigner;
      detail = orgName ? `${orgName} · ${facadeInvitation.leadB2bSigner}` : facadeInvitation.leadB2bSigner;
      body = facadeInvitation.leadB2bSigner;
      createAccountLabel = facadeInvitation.createAccountEmployer;
      useInviteLabel = facadeInvitation.useInviteB2bSigner(orgName || "votre structure");
      steps = facadeInvitation.stepsB2bSigner;
      showDiscordSecondary = false;
    } else if (resolved.invite.kind === PortalInviteKind.MATTER_CLIENT && resolved.invite.matter) {
      title = facadeInvitation.titleMatter;
      detail = `${resolved.invite.matter.number} · ${resolved.invite.matter.title}`;
    } else if (resolved.invite.clientRecord) {
      title = facadeInvitation.titleClient;
      detail = resolved.invite.clientRecord.displayName;
    }
  }

  let canConsumeInvite = true;
  if (resolved.ok && session?.user?.id && inviteKindRequiresCabinetCredentials(resolved.invite.kind)) {
    const credUser = await scorpDb.user.findUnique({
      where: { id: session.user.id },
      select: { loginUsername: true, passwordHash: true },
    });
    canConsumeInvite = credUser ? userHasCabinetCredentials(credUser) : false;
  }

  return (
    <>
      <PublicPageHeader
        kicker={facadeGate.secureChannelLabel}
        title={title}
        description={detail}
        className="lg:hidden"
        hud
        breadcrumb="login"
      />
      <div className="mx-auto max-w-lg px-4 py-10 md:py-16">
        <SecureAccessPanel channelLabel={facadeGate.secureChannelLabel}>
          {err ? (
            <p className="rounded border border-amber-900/60 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">{err}</p>
          ) : (
            <>
              <p className="text-sm text-[var(--scorp-muted)]">{body}</p>
              {steps ? <InvitationStepsHint steps={steps} /> : null}
              <div className="mt-8 flex flex-col gap-4">
                {session?.user?.id ? (
                  canConsumeInvite ? (
                    <InvitationConsumeButton inviteToken={token} label={useInviteLabel} />
                  ) : (
                    <>
                      <p className="text-sm text-amber-100">{facadeInvitation.errorCredentialsRequired}</p>
                      <Link
                        href={`/portal/compte?inviteToken=${encodeURIComponent(token)}`}
                        className="scorp-btn-primary w-full text-center"
                      >
                        {facadeInvitation.defineCabinetCredentials}
                      </Link>
                    </>
                  )
                ) : (
                  <>
                    <Link
                      href={`/inscription?token=${encodeURIComponent(token)}`}
                      className="scorp-btn-primary w-full text-center"
                    >
                      {createAccountLabel}
                    </Link>
                    <p className="text-center text-xs text-[var(--scorp-muted)]">{facadeInvitation.orLogin}</p>
                    <Link
                      href={`/login?callbackUrl=${encodeURIComponent(`/invitation/${encodeURIComponent(token)}`)}`}
                      className="scorp-link text-center text-sm"
                    >
                      {facadeInvitation.loginExisting}
                    </Link>
                  </>
                )}
                {showDiscordSecondary ? (
                  <div className="border-t border-[var(--scorp-border)] pt-4">
                    <ScorpDiscordSignInButton
                      label={facadeInvitation.discordOptional}
                      callbackUrl={
                        session?.user?.id
                          ? `/portal/compte?inviteToken=${encodeURIComponent(token)}`
                          : `/invitation/${encodeURIComponent(token)}`
                      }
                      className="scorp-btn-secondary w-full"
                    />
                  </div>
                ) : (
                  <details className="border-t border-[var(--scorp-border)] pt-4 text-sm">
                    <summary className="cursor-pointer text-[var(--scorp-muted)]">{facadeInvitation.discordOtherMethod}</summary>
                    <div className="mt-3">
                      <ScorpDiscordSignInButton
                        label={facadeInvitation.discordOptional}
                        callbackUrl={
                        session?.user?.id
                          ? `/portal/compte?inviteToken=${encodeURIComponent(token)}`
                          : `/invitation/${encodeURIComponent(token)}`
                      }
                        className="scorp-btn-secondary w-full"
                      />
                    </div>
                  </details>
                )}
              </div>
            </>
          )}
          <p className="mt-8 text-xs text-[var(--scorp-muted)]">
            <Link href="/" className="scorp-link">
              ← Retour à la vitrine
            </Link>
          </p>
        </SecureAccessPanel>
      </div>
    </>
  );
}