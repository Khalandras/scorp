import Link from "next/link";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { PortalCompteWorkspace } from "@/components/portal/compte/PortalCompteWorkspace";
import { facadeAccount, facadeInvitation } from "@/content/facade";
import { resolveAvatarSourceLabel } from "@/lib/portal/compte-avatar-source";
import { resolveAvatarUrl, resolveDisplayName } from "@/lib/scorp-user-presentation";
import { requireUser } from "@/lib/session";
import { ProfileStatus, RequestStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";
import { siteRoleLabelFr } from "@/lib/site-role-label";

function profileStatusLabelFr(status: ProfileStatus | undefined): string {
  switch (status) {
    case ProfileStatus.ACTIVE:
      return "Profil actif";
    case ProfileStatus.DRAFT:
      return "Profil à compléter";
    default:
      return "Compte portail";
  }
}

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
  const avatarSource = resolveAvatarSourceLabel(user, session);

  const [lastRequest, patronPending] = await Promise.all([
    scorpDb.accessRequest.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    scorpDb.patronAttachmentRequest.findFirst({
      where: { requesterUserId: user.id, status: RequestStatus.PENDING },
    }),
  ]);

  let accessNote: string | null = null;
  if (user.siteRole === SiteRole.VISITOR) {
    if (lastRequest?.status === RequestStatus.PENDING) {
      accessNote = facadeAccount.requestPending;
    } else if (lastRequest?.status === RequestStatus.REJECTED) {
      accessNote = lastRequest.resolutionNote
        ? `${facadeAccount.requestRejected} ${lastRequest.resolutionNote}`
        : facadeAccount.requestRejected;
    } else if (lastRequest?.status !== RequestStatus.APPROVED) {
      accessNote = facadeAccount.visitorHint;
    } else {
      accessNote = facadeAccount.requestApproved;
    }
  } else if (lastRequest?.status === RequestStatus.PENDING) {
    accessNote = facadeAccount.requestPending;
  } else if (lastRequest?.status === RequestStatus.REJECTED) {
    accessNote = lastRequest.resolutionNote
      ? `${facadeAccount.requestRejected} ${lastRequest.resolutionNote}`
      : facadeAccount.requestRejected;
  }
  const roleLabel = siteRoleLabelFr(user.siteRole, Boolean(user.isCeo));
  const cabinetAttention =
    Boolean(patronPending) ||
    lastRequest?.status === RequestStatus.PENDING ||
    user.siteRole === SiteRole.VISITOR;

  const inviteBanner = inviteToken ? (
    <p className="mb-3 rounded border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-100">
      {facadeInvitation.credentialsPendingEmployer}{" "}
      <Link href={`/invitation/${encodeURIComponent(inviteToken)}`} className="scorp-link">
        {facadeInvitation.returnToInvitation}
      </Link>
    </p>
  ) : null;

  return (
    <PortalPageFrame title={facadeAccount.pageTitle} kicker={facadeAccount.kicker} headingLayout="inline">
      <PortalCompteWorkspace
        displayName={displayName}
        avatarUrl={avatarUrl}
        avatarSource={avatarSource}
        roleLabel={roleLabel}
        profileStatusLabel={profileStatusLabelFr(user.profile?.profileStatus)}
        loginUsername={user.loginUsername}
        hasPassword={Boolean(user.passwordHash)}
        discordLinked={Boolean(user.discordId)}
        discordUsername={user.discordUsername}
        inviteReturnHref={
          inviteToken ? `/invitation/${encodeURIComponent(inviteToken)}` : undefined
        }
        profileDisplayName={user.profile?.displayName ?? ""}
        profileTitle={user.profile?.title ?? ""}
        profilePhone={user.profile?.phoneRp ?? ""}
        profileBio={user.profile?.bio ?? ""}
        roleLabelAccess={roleLabel}
        accessNote={accessNote}
        patronPending={Boolean(patronPending)}
        siteRole={user.siteRole}
        cabinetAttention={cabinetAttention}
        inviteBanner={inviteBanner}
      />
    </PortalPageFrame>
  );
}