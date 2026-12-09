import { inviteOrganizationMemberAdmin, updateUserAdmin } from "@/app/admin-actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { rolesForStaff, SITE_ROLE_LABELS } from "@/lib/admin-roles";
import { requireStaff } from "@/lib/session";
import { scorpDb, type ClientKind, type SiteRole } from "@khalandras/db-scorp";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { user: actor } = await requireStaff();
  const { q } = await searchParams;
  const assignable = rolesForStaff(actor.isCeo);

  const organizations = await scorpDb.employerOrganization.findMany({
    where: { status: "ACTIVE" },
    orderBy: { displayName: "asc" },
    take: 80,
    select: { id: true, displayName: true },
  });

  const users = await scorpDb.user.findMany({
    where: q
      ? {
          OR: [
            { discordUsername: { contains: q, mode: "insensitive" } },
            { profile: { displayName: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {},
    include: { profile: true },
    orderBy: { createdAt: "desc" },
    take: 80,
  });

  return (
    <PortalPageFrame title="Comptes" kicker="Administration">
      <AdminNav />
      <form className="portal-card mt-2 flex gap-2 p-4">
        <input name="q" defaultValue={q} placeholder="Nom ou Discord" className="scorp-field flex-1" />
        <button type="submit" className="scorp-btn-ghost px-4 py-2 text-sm">
          Rechercher
        </button>
      </form>
      <div className="mt-8 space-y-6">
        {users.map((u) => (
          <article key={u.id} className="portal-card p-5">
            <form action={updateUserAdmin} className="flex flex-col gap-4">
              <input type="hidden" name="userId" value={u.id} />
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="text-xs text-[var(--scorp-muted)]">Discord : {u.discordUsername}</p>
                  <p className="text-xs text-zinc-500">Inscrit le {u.createdAt.toLocaleDateString("fr-FR")}</p>
                </div>
                {u.isBanned ? (
                  <span className="text-xs uppercase tracking-wider text-red-400">Banni</span>
                ) : null}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block text-sm">
                  Nom affiché
                  <input
                    name="profileDisplayName"
                    defaultValue={u.profile?.displayName ?? ""}
                    className="scorp-field mt-1 w-full"
                  />
                </label>
                <label className="block text-sm">
                  Titre vitrine
                  <input name="profileTitle" defaultValue={u.profile?.title ?? ""} className="scorp-field mt-1 w-full" />
                </label>
                <label className="block text-sm">
                  Rôle site
                  <select name="siteRole" defaultValue={u.siteRole} className="scorp-field mt-1 w-full">
                    {assignable.map((r: SiteRole) => (
                      <option key={r} value={r}>
                        {SITE_ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  Profil client
                  <select
                    name="clientKind"
                    defaultValue={u.profile?.clientKind ?? "INDIVIDUAL"}
                    className="scorp-field mt-1 w-full"
                  >
                    {(["INDIVIDUAL", "ORG_MEMBER", "MIXED"] as ClientKind[]).map((k) => (
                      <option key={k} value={k}>
                        {k === "INDIVIDUAL"
                          ? "Particulier"
                          : k === "ORG_MEMBER"
                            ? "Membre entreprise"
                            : "Mixte"}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm md:col-span-2">
                  Organisation cliente (1er membre / CEO)
                  <select name="organizationId" className="scorp-field mt-1 w-full" defaultValue="">
                    <option value="">Aucune</option>
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  Rôle dans l&apos;org
                  <select name="orgRole" defaultValue="CEO" className="scorp-field mt-1 w-full">
                    <option value="CEO">CEO</option>
                    <option value="LEGAL_REP">Représentant légal</option>
                    <option value="MANAGER">Manager</option>
                    <option value="EMPLOYEE">Employé</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                {actor.isCeo ? (
                  <>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name="ledgerAccess" defaultChecked={u.ledgerAccess} />
                      Registre (lecture)
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name="ledgerWrite" defaultChecked={u.ledgerWrite} />
                      Registre (écriture)
                    </label>
                  </>
                ) : (
                  <span className="text-xs text-[var(--scorp-muted)]">
                    Registre : réservé à la direction ({u.ledgerAccess ? "lecture" : "non"}
                    {u.ledgerWrite ? ", écriture" : ""})
                  </span>
                )}
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="showOnVitrine" defaultChecked={u.showOnVitrine} />
                  Vitrine équipe
                </label>
                {actor.isCeo ? (
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="khandralasModerator" defaultChecked={u.khandralasModerator} />
                    Modération admin
                  </label>
                ) : null}
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="isBanned"
                    defaultChecked={u.isBanned}
                    disabled={u.id === actor.id}
                  />
                  Accès refusé (ban)
                </label>
              </div>
              <button type="submit" className="scorp-btn-primary self-start px-5 py-2 text-sm">
                Enregistrer
              </button>
            </form>
            {(u.profile?.clientKind === "ORG_MEMBER" || u.profile?.clientKind === "MIXED") && (
              <form action={inviteOrganizationMemberAdmin} className="mt-4 flex flex-wrap items-end gap-3 border-t border-white/10 pt-4">
                <input type="hidden" name="userId" value={u.id} />
                <label className="block text-sm min-w-[12rem] flex-1">
                  Invitation org (PENDING)
                  <select name="organizationId" className="scorp-field mt-1 w-full" required defaultValue="">
                    <option value="" disabled>
                      Choisir…
                    </option>
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.displayName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  Rôle
                  <select name="orgRole" defaultValue="EMPLOYEE" className="scorp-field mt-1 w-full">
                    <option value="EMPLOYEE">Employé</option>
                    <option value="MANAGER">Manager</option>
                    <option value="LEGAL_REP">Représentant légal</option>
                    <option value="CEO">CEO</option>
                  </select>
                </label>
                <button type="submit" className="scorp-btn-ghost px-4 py-2 text-sm">
                  Inviter
                </button>
              </form>
            )}
          </article>
        ))}
      </div>
      {users.length === 0 ? <p className="mt-8 text-sm text-[var(--scorp-muted)]">Aucun compte.</p> : null}
    </PortalPageFrame>
  );
}
