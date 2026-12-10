"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge } from "@/components/admin/AdminStatusBadge";
import { UserAdminDrawer } from "@/components/admin/UserAdminDrawer";
import { siteRoleDisplayBadge } from "@/lib/admin/admin-labels";
import { haystackIncludes } from "@/lib/portal/search-normalize";
import type { ClientKind, SiteRole } from "@khalandras/db-scorp";

export type AdminUserRow = {
  id: string;
  discordUsername: string;
  createdAt: string;
  siteRole: SiteRole;
  isCeo: boolean;
  isBanned: boolean;
  ledgerAccess: boolean;
  ledgerWrite: boolean;
  showOnVitrine: boolean;
  khandralasModerator: boolean;
  profileDisplayName: string;
  profileTitle: string;
  clientKind: ClientKind;
  linkedOrgNames: string[];
};

type OrgOption = { id: string; displayName: string };

type UserFilter = "all" | "staff" | "patrons" | "cortex" | "banned";

const FILTERS: { id: UserFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "staff", label: "Staff S·CORP." },
  { id: "patrons", label: "Patrons / Copatrons" },
  { id: "cortex", label: "Accès Cortex" },
  { id: "banned", label: "Bannis" },
];

function isStaffRow(u: AdminUserRow): boolean {
  return (
    u.isCeo ||
    u.khandralasModerator ||
    u.siteRole === "ASSISTANT" ||
    u.siteRole === "MANAGER" ||
    u.siteRole === "CEO"
  );
}

export function UsersAdminWorkspace({
  users,
  organizations,
  assignableRoles,
  actorIsCeo,
  actorId,
}: {
  users: AdminUserRow[];
  organizations: OrgOption[];
  assignableRoles: SiteRole[];
  actorIsCeo: boolean;
  actorId: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim();
    return users.filter((u) => {
      if (filter === "staff" && !isStaffRow(u)) return false;
      if (filter === "patrons" && u.linkedOrgNames.length === 0) return false;
      if (filter === "cortex" && !u.ledgerAccess) return false;
      if (filter === "banned" && !u.isBanned) return false;
      if (!q) return true;
      return haystackIncludes(
        [u.profileDisplayName, u.discordUsername, u.profileTitle, ...u.linkedOrgNames].join(" "),
        q,
      );
    });
  }, [users, query, filter]);

  const selected = users.find((u) => u.id === selectedId) ?? null;

  return (
    <div className="mt-4">
      <div className="portal-card portal-card--holo flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nom, Discord, structure…"
          className="scorp-field flex-1"
        />
        <UserFilterChips filter={filter} onChange={setFilter} />
      </div>

      <div className="portal-card portal-card--holo mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--portal-border)] text-xs uppercase tracking-wider text-[var(--scorp-muted)]">
              <th className="px-3 py-2 font-normal">Nom</th>
              <th className="px-3 py-2 font-normal">Discord</th>
              <th className="px-3 py-2 font-normal">Rôle</th>
              <th className="px-3 py-2 font-normal">Cortex</th>
              <th className="px-3 py-2 font-normal">Structure</th>
              <th className="px-3 py-2 font-normal" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => {
              const roleBadge = siteRoleDisplayBadge(u);
              const orgLabel =
                u.linkedOrgNames.length === 0
                  ? "—"
                  : u.linkedOrgNames.length === 1
                    ? u.linkedOrgNames[0]
                    : `${u.linkedOrgNames[0]} +${u.linkedOrgNames.length - 1}`;
              return (
                <tr key={u.id} className="border-b border-[var(--portal-border)]/60 last:border-0">
                  <td className="px-3 py-2 text-white">
                    {u.profileDisplayName || "—"}
                    {u.isBanned ? (
                      <span className="ml-2 text-[10px] uppercase text-red-400">Banni</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 text-xs text-[var(--scorp-muted)]">{u.discordUsername}</td>
                  <td className="px-3 py-2">
                    <AdminStatusBadge label={roleBadge.label} tone={roleBadge.tone} />
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {u.ledgerAccess ? (
                      <span className="text-[var(--scorp-gold)]">Oui</span>
                    ) : (
                      <span className="text-[var(--scorp-muted)]">Non</span>
                    )}
                  </td>
                  <td className="max-w-[10rem] truncate px-3 py-2 text-xs text-[var(--scorp-muted)]">
                    {orgLabel}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      className="scorp-btn-ghost px-3 py-1 text-xs"
                      onClick={() => setSelectedId(u.id)}
                    >
                      Configurer
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="p-4 text-sm text-[var(--scorp-muted)]">Aucun compte pour ce filtre.</p>
        ) : null}
      </div>

      <UserAdminDrawer
        user={selected}
        organizations={organizations}
        assignableRoles={assignableRoles}
        actorIsCeo={actorIsCeo}
        actorId={actorId}
        open={selectedId !== null}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}

function UserFilterChips({
  filter,
  onChange,
}: {
  filter: UserFilter;
  onChange: (f: UserFilter) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onChange(f.id)}
          className={`rounded border px-2 py-1 text-[10px] uppercase tracking-wider ${
            filter === f.id
              ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
              : "border-[var(--portal-border)] text-[var(--scorp-muted)]"
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}