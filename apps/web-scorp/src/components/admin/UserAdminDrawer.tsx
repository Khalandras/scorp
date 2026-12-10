"use client";

import { inviteOrganizationMemberAdmin, updateUserAdmin } from "@/app/admin-actions";
import { SITE_ROLE_LABELS } from "@/lib/admin-roles";
import { clientKindLabel } from "@/lib/admin/admin-labels";
import type { ClientKind, SiteRole } from "@khalandras/db-scorp";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { AdminUserRow } from "./UsersAdminWorkspace";

type OrgOption = { id: string; displayName: string };

export function UserAdminDrawer({
  user,
  organizations,
  assignableRoles,
  actorIsCeo,
  actorId,
  open,
  onClose,
}: {
  user: AdminUserRow | null;
  organizations: OrgOption[];
  assignableRoles: SiteRole[];
  actorIsCeo: boolean;
  actorId: string;
  open: boolean;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [orgQuery, setOrgQuery] = useState("");
  const [inviteOrgQuery, setInviteOrgQuery] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setOrgQuery("");
      setInviteOrgQuery("");
    }
  }, [open, user?.id]);

  const filteredOrgs = useMemo(() => {
    const q = orgQuery.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter((o) => o.displayName.toLowerCase().includes(q));
  }, [organizations, orgQuery]);

  const filteredInviteOrgs = useMemo(() => {
    const q = inviteOrgQuery.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter((o) => o.displayName.toLowerCase().includes(q));
  }, [organizations, inviteOrgQuery]);

  if (!open || !mounted || !user) return null;

  const showInvite =
    user.clientKind === "ORG_MEMBER" || user.clientKind === "MIXED";

  return createPortal(
    <div className="fixed inset-0 z-[200] flex justify-end bg-black/50 normal-case" role="dialog" aria-modal>
      <button type="button" className="flex-1" aria-label="Fermer" onClick={onClose} />
      <aside className="portal-card portal-corner-frame relative z-[1] h-full w-full max-w-lg overflow-y-auto border-l border-[var(--portal-border)] bg-[var(--portal-depth-panel)] p-4 shadow-2xl normal-case">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-[var(--scorp-gold)]">Configurer le compte</h2>
          <button type="button" onClick={onClose} className="text-xs text-[var(--scorp-muted)]">
            Fermer
          </button>
        </div>
        <p className="mt-2 text-white">{user.profileDisplayName || user.discordUsername}</p>
        <p className="text-xs text-[var(--scorp-muted)]">Discord : {user.discordUsername}</p>

        <form action={updateUserAdmin} className="mt-4 flex flex-col gap-4">
          <input type="hidden" name="userId" value={user.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              Nom affiché
              <input
                name="profileDisplayName"
                defaultValue={user.profileDisplayName}
                className="scorp-field mt-1 w-full"
              />
            </label>
            <label className="block text-sm">
              Titre vitrine
              <input name="profileTitle" defaultValue={user.profileTitle} className="scorp-field mt-1 w-full" />
            </label>
            <label className="block text-sm">
              Rôle site
              <select name="siteRole" defaultValue={user.siteRole} className="scorp-field mt-1 w-full">
                {assignableRoles.map((r) => (
                  <option key={r} value={r}>
                    {SITE_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Profil client
              <select name="clientKind" defaultValue={user.clientKind} className="scorp-field mt-1 w-full">
                {(["INDIVIDUAL", "ORG_MEMBER", "MIXED"] as ClientKind[]).map((k) => (
                  <option key={k} value={k}>
                    {clientKindLabel(k)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm sm:col-span-2">
              Rechercher une structure
              <input
                value={orgQuery}
                onChange={(e) => setOrgQuery(e.target.value)}
                placeholder="Filtrer la liste…"
                className="scorp-field mt-1 w-full"
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              Organisation cliente (1er membre / CEO)
              <select name="organizationId" className="scorp-field mt-1 w-full" defaultValue="">
                <option value="">Aucune</option>
                {filteredOrgs.map((org) => (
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
            {actorIsCeo ? (
              <>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="ledgerAccess" defaultChecked={user.ledgerAccess} />
                  Registre (lecture)
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="ledgerWrite" defaultChecked={user.ledgerWrite} />
                  Registre (écriture)
                </label>
              </>
            ) : (
              <span className="text-xs text-[var(--scorp-muted)]">
                Registre : réservé à la direction ({user.ledgerAccess ? "lecture" : "non"}
                {user.ledgerWrite ? ", écriture" : ""})
              </span>
            )}
            <label className="flex items-center gap-2">
              <input type="checkbox" name="showOnVitrine" defaultChecked={user.showOnVitrine} />
              Vitrine équipe
            </label>
            {actorIsCeo ? (
              <label className="flex items-center gap-2">
                <input type="checkbox" name="khandralasModerator" defaultChecked={user.khandralasModerator} />
                Modération admin
              </label>
            ) : null}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="isBanned"
                defaultChecked={user.isBanned}
                disabled={user.id === actorId}
              />
              Accès refusé (ban)
            </label>
          </div>
          <button type="submit" className="scorp-btn-primary self-start px-5 py-2 text-sm">
            Enregistrer
          </button>
        </form>

        {showInvite ? (
          <form
            action={inviteOrganizationMemberAdmin}
            className="mt-6 flex flex-col gap-3 border-t border-[var(--portal-border)] pt-4"
          >
            <input type="hidden" name="userId" value={user.id} />
            <p className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">Invitation structure</p>
            <label className="block text-sm">
              Filtrer structures
              <input
                value={inviteOrgQuery}
                onChange={(e) => setInviteOrgQuery(e.target.value)}
                className="scorp-field mt-1 w-full"
              />
            </label>
            <label className="block text-sm">
              Organisation
              <select name="organizationId" className="scorp-field mt-1 w-full" required defaultValue="">
                <option value="" disabled>
                  Choisir…
                </option>
                {filteredInviteOrgs.map((org) => (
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
            <button type="submit" className="scorp-btn-ghost self-start px-4 py-2 text-sm">
              Inviter
            </button>
          </form>
        ) : null}
      </aside>
    </div>,
    document.body,
  );
}