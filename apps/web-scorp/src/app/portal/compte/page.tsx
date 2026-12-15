import Link from "next/link";
import { ProfileAvatarEditor } from "@/components/portal/ProfileAvatarEditor";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { updateCabinetProfile } from "@/app/profile-actions";
import { facadeAccount, facadeInvitation, facadeOnboarding } from "@/content/facade";
import { resolveAvatarUrl, resolveDisplayName } from "@/lib/scorp-user-presentation";
import { InboxThreadPanel } from "@/components/portal/inbox/InboxThreadPanel";
import { PortalAccountSecurityPanel } from "@/components/portal/PortalAccountSecurityPanel";
import { PortalDisplayPreferencesPanel } from "@/components/portal/PortalDisplayPreferencesPanel";
import { SignatureFontFaces } from "@/components/portal/SignatureFontFaces";
import { SignatureOfficiellePanel } from "@/components/portal/SignatureOfficiellePanel";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";
import { requireUser } from "@/lib/session";
import { RequestStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function PortalComptePage({
  searchParams,
}: {
  searchParams: Promise<{ inviteToken?: string }>;
}) {
  const { session, user } = await requireUser();
  const sp = await searchParams;
  const inviteToken = sp.inviteToken?.trim();
  const displayName = resolveDisplayName(user, session);
  const avatarUrl = resolveAvatarUrl(user, session);

  const [lastRequest, patronPending, accountClaims] = await Promise.all([
    scorpDb.accessRequest.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    scorpDb.patronAttachmentRequest.findFirst({
      where: { requesterUserId: user.id, status: RequestStatus.PENDING },
    }),
    scorpDb.accountClaimRequest.findMany({
      where: { requesterUserId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  let accessNote: string = facadeAccount.visitorHint;
  if (lastRequest?.status === RequestStatus.PENDING) {
    accessNote = facadeAccount.requestPending;
  } else if (lastRequest?.status === RequestStatus.APPROVED) {
    accessNote = facadeAccount.requestApproved;
  } else if (lastRequest?.status === RequestStatus.REJECTED) {
    accessNote = lastRequest.resolutionNote
      ? `${facadeAccount.requestRejected} ${lastRequest.resolutionNote}`
      : facadeAccount.requestRejected;
  }

  return (
    <PortalPageFrame title={facadeAccount.pageTitle} kicker={facadeAccount.kicker}>
      <SignatureFontFaces />
      <div className="flex max-w-4xl flex-col gap-4">
        {inviteToken ? (
          <p className="rounded border border-amber-900/60 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
            {facadeInvitation.credentialsPendingEmployer}{" "}
            <Link href={`/invitation/${encodeURIComponent(inviteToken)}`} className="scorp-link">
              {facadeInvitation.returnToInvitation}
            </Link>
          </p>
        ) : null}
        <div className="grid gap-4 md:grid-cols-2">
          <ProfileAvatarEditor displayName={displayName} previewUrl={avatarUrl} />
          <SignatureOfficiellePanel
            defaultText={user.profile?.signatureText ?? user.profile?.displayName ?? displayName}
            defaultFont={user.profile?.signatureFont ?? "Caveat"}
            defaultTitle={user.profile?.signatureTitle ?? user.profile?.title ?? ""}
            fonts={loadSignatureFontCatalog()}
            compact
          />
        </div>

        <section className="portal-card p-4">
          <h2 className="font-display text-xl text-white">{facadeAccount.identityTitle}</h2>
          <form action={updateCabinetProfile} className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              <span className="text-[var(--scorp-text)]">{facadeAccount.displayNameLabel}</span>
              <input
                name="displayName"
                required
                defaultValue={user.profile?.displayName ?? ""}
                className="scorp-field mt-2 w-full"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--scorp-text)]">{facadeAccount.titleLabel}</span>
              <input
                name="title"
                defaultValue={user.profile?.title ?? ""}
                className="scorp-field mt-2 w-full"
                placeholder="Ex. Client · affaires"
              />
            </label>
            <label className="block text-sm md:col-span-2">
              <span className="text-[var(--scorp-text)]">{facadeAccount.phoneLabel}</span>
              <input
                name="phoneRp"
                defaultValue={user.profile?.phoneRp ?? ""}
                className="scorp-field mt-2 w-full md:max-w-md"
              />
            </label>
            <label className="block text-sm md:col-span-2">
              <span className="text-[var(--scorp-text)]">{facadeAccount.bioLabel}</span>
              <textarea
                name="bio"
                rows={3}
                defaultValue={user.profile?.bio ?? ""}
                className="scorp-field mt-2 w-full"
              />
            </label>
            <div className="md:col-span-2">
              <button type="submit" className="scorp-btn-primary w-fit">
                {facadeAccount.saveProfile}
              </button>
            </div>
          </form>
        </section>

        <PortalAccountSecurityPanel
          loginUsername={user.loginUsername}
          hasPassword={Boolean(user.passwordHash)}
          discordLinked={Boolean(user.discordId)}
          discordUsername={user.discordUsername}
          inviteReturnHref={
            inviteToken ? `/invitation/${encodeURIComponent(inviteToken)}` : undefined
          }
        />

        <PortalDisplayPreferencesPanel />

        <InboxThreadPanel title="Mes échanges avec le cabinet" />

        <section className="portal-card p-4">
          <h2 className="font-display text-xl text-white">{facadeAccount.accessTitle}</h2>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">
            Rôle : <span className="text-[var(--scorp-text)]">{user.siteRole}</span>
          </p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">{accessNote}</p>
          {patronPending ? (
            <p className="mt-2 text-sm text-amber-100">{facadeAccount.patronPending}</p>
          ) : null}
          {accountClaims.length > 0 ? (
            <ul className="mt-3 space-y-1 text-xs text-[var(--scorp-muted)]">
              {accountClaims.map((c) => (
                <li key={c.id}>
                  Demande {c.kind} · {c.status}
                  {c.resolutionNote ? ` · ${c.resolutionNote}` : ""}
                </li>
              ))}
            </ul>
          ) : null}
          {(user.siteRole === SiteRole.VISITOR || user.siteRole === SiteRole.CLIENT) && (
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <Link href="/onboarding" className="scorp-link">
                {facadeAccount.onboardingLink}
              </Link>
              <Link href="/onboarding" className="scorp-link">
                {facadeOnboarding.compteCreateOrgLink}
              </Link>
            </div>
          )}
        </section>
      </div>
    </PortalPageFrame>
  );
}
