import { scorpDb } from "@khalandras/db-scorp";
import { facadeLabels, facadeTeamLead, facadeTeamPartner, facadeVitrineTeamBios } from "@/content/facade";

function resolveVitrineBio(displayName: string, dbBio: string | null | undefined): string | null {
  const trimmed = dbBio?.trim();
  if (trimmed) return trimmed;
  return facadeVitrineTeamBios[displayName.trim().toLowerCase()] ?? null;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function isZacharySinclairProfile(displayName: string | null | undefined): boolean {
  if (!displayName) return false;
  const n = displayName.toLowerCase();
  return n.includes("zachary") && n.includes("sinclair");
}

function isLazarusSinclairProfile(displayName: string | null | undefined): boolean {
  if (!displayName) return false;
  const n = displayName.toLowerCase();
  return n.includes("lazarus") && n.includes("sinclair");
}

function TeamCard({
  hudRef,
  name,
  title,
  subtitle,
  bio,
  avatarUrl,
  featured = false,
}: {
  hudRef: string;
  name: string;
  title: string;
  subtitle?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  featured?: boolean;
}) {
  return (
    <li
      className={`scorp-marble-surface scorp-hud-panel scorp-hud-interactive scorp-hud-chroma-hover scorp-hud-reticle-hover scorp-hud-chamfer overflow-hidden ${
        featured ? "border-[color-mix(in_srgb,var(--scorp-gold)_28%,transparent)]" : ""
      }`}
    >
      <p className="scorp-hud-pole-label border-b border-[var(--scorp-border)] px-6 py-3">{hudRef}</p>
      <div className="flex items-center gap-4 border-b border-[var(--scorp-border)] p-6">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
        ) : (
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-full border bg-[var(--scorp-surface)] font-display text-lg text-[var(--scorp-gold)] ${
              featured ? "border-[var(--scorp-gold)]" : "border-[var(--scorp-border)]"
            }`}
            aria-hidden
          >
            {initials(name)}
          </span>
        )}
        <div>
          <p className="font-display text-xl text-white">{name}</p>
          <p className="text-sm text-[var(--scorp-gold)]">{title}</p>
          {subtitle ? <p className="mt-1 text-xs text-[var(--scorp-muted)]">{subtitle}</p> : null}
        </div>
      </div>
      {bio ? <p className="p-6 pt-4 text-sm leading-relaxed text-[var(--scorp-muted)]">{bio}</p> : null}
    </li>
  );
}

export async function TeamSection() {
  const members = await scorpDb.user.findMany({
    where: { showOnVitrine: true, profile: { isNot: null } },
    include: { profile: true },
    orderBy: [{ isCeo: "desc" }, { createdAt: "asc" }],
    take: 12,
  });

  const ceoFromDb = members.find(
    (m) => m.isCeo || isZacharySinclairProfile(m.profile?.displayName),
  );
  const partnerFromDb = members.find((m) => isLazarusSinclairProfile(m.profile?.displayName));

  const collaborators = members.filter((m) => {
    if (m.isCeo) return false;
    const name = m.profile?.displayName;
    if (isZacharySinclairProfile(name) || isLazarusSinclairProfile(name)) return false;
    return true;
  });

  const leadCard = (
    <TeamCard
      featured
      hudRef={facadeTeamLead.hudRef}
      name={ceoFromDb?.profile?.displayName ?? facadeTeamLead.displayName}
      title={facadeTeamLead.roleLine}
      subtitle={ceoFromDb?.profile?.title ?? facadeTeamLead.title}
      bio={resolveVitrineBio(
        ceoFromDb?.profile?.displayName ?? facadeTeamLead.displayName,
        ceoFromDb?.profile?.bio ?? facadeTeamLead.bio,
      )}
      avatarUrl={ceoFromDb?.profile?.avatarUrl}
    />
  );

  const partnerCard = (
    <TeamCard
      featured
      hudRef={facadeTeamPartner.hudRef}
      name={partnerFromDb?.profile?.displayName ?? facadeTeamPartner.displayName}
      title={facadeTeamPartner.roleLine}
      subtitle={partnerFromDb?.profile?.title ?? facadeTeamPartner.title}
      bio={resolveVitrineBio(
        partnerFromDb?.profile?.displayName ?? facadeTeamPartner.displayName,
        partnerFromDb?.profile?.bio ?? facadeTeamPartner.bio,
      )}
      avatarUrl={partnerFromDb?.profile?.avatarUrl}
    />
  );

  if (collaborators.length === 0) {
    return (
      <ul className="grid gap-6 sm:grid-cols-2">
        {leadCard}
        {partnerCard}
        <li className="scorp-marble-surface scorp-hud-panel scorp-hud-chamfer flex items-center p-8 sm:col-span-2">
          <p className="text-[var(--scorp-muted)]">
            Autres collaborateurs présentés sur demande. L&apos;{facadeLabels.internalSpaceLower} permet un échange
            direct avec le cabinet.
          </p>
        </li>
      </ul>
    );
  }

  let collabIndex = 0;

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {leadCard}
      {partnerCard}
      {collaborators.map((m) => {
        collabIndex += 1;
        const name = m.profile?.displayName ?? "Collaborateur";
        const collabRef = `COLLAB · ${String(collabIndex).padStart(2, "0")}`;
        return (
          <TeamCard
            key={m.id}
            hudRef={collabRef}
            name={name}
            title={m.profile?.title ?? "Collaborateur"}
            bio={resolveVitrineBio(name, m.profile?.bio)}
            avatarUrl={m.profile?.avatarUrl}
          />
        );
      })}
    </ul>
  );
}