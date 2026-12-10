"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getOrgAccessSummary, grantsForOrgRole } from "@/lib/org/grants";

type MemberRow = {
  id: string;
  orgRole: string;
  status: string;
  grants: unknown;
  user: {
    id: string;
    loginUsername: string | null;
    discordUsername: string | null;
    profile: { displayName: string } | null;
  };
};

type SuggestRow = {
  id: string;
  displayName: string;
  loginUsername: string | null;
  discordUsername: string | null;
};

const ROLE_OPTIONS = [
  { value: "CEO", label: "Patron titulaire" },
  { value: "CO_OWNER", label: "Co-patron" },
  { value: "MANAGER", label: "Responsable" },
] as const;

const BADGE_SHORT: Record<string, string> = {
  mandats_gestion: "Mandats",
  cdi_gestion: "CDI",
  b2b_signature: "B2B",
  affaires_org: "Affaires",
  gouvernance_membres: "Accès",
};

export function OrgGovernancePanel({
  orgId,
  orgDisplayName,
  ownerUserId,
}: {
  orgId: string;
  orgDisplayName: string;
  ownerUserId: string | null;
}) {
  const router = useRouter();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(ownerUserId);
  const [query, setQuery] = useState("");
  const debouncedQ = useDebouncedValue(query, 200);
  const [suggest, setSuggest] = useState<SuggestRow[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [orgRole, setOrgRole] = useState<(typeof ROLE_OPTIONS)[number]["value"]>("CO_OWNER");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [coOwnerInviteUrl, setCoOwnerInviteUrl] = useState<string | null>(null);
  const [coOwnerInviteBusy, setCoOwnerInviteBusy] = useState(false);

  const loadMembers = useCallback(async () => {
    const res = await fetch(`/api/portal/employer-orgs/${orgId}/members`);
    if (!res.ok) return;
    const data = (await res.json()) as { members: MemberRow[]; ownerUserId: string | null };
    setMembers(data.members ?? []);
    setOwnerId(data.ownerUserId);
  }, [orgId]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    if (debouncedQ.length < 1) {
      setSuggest([]);
      return;
    }
    void fetch(
      `/api/portal/users/suggest?q=${encodeURIComponent(debouncedQ)}&organizationId=${encodeURIComponent(orgId)}`,
    )
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: SuggestRow[] }) => setSuggest(data.items ?? []));
  }, [debouncedQ, orgId]);

  const preview = useMemo(() => {
    return getOrgAccessSummary({
      orgRole,
      status: "ACTIVE",
      grants: grantsForOrgRole(orgRole),
      userId: "preview",
      ownerUserId: orgRole === "CEO" ? "preview" : ownerId,
    });
  }, [orgRole, ownerId]);

  async function addMember() {
    if (!selectedUserId) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/portal/employer-orgs/${orgId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: selectedUserId, orgRole }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Ajout refusé.");
      return;
    }
    setQuery("");
    setSelectedUserId("");
    void loadMembers();
    router.refresh();
  }

  async function transferPatron(userId: string) {
    if (!window.confirm(`Transférer le titre de patron titulaire de ${orgDisplayName} ? L'ancien titulaire devient co-patron.`)) {
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/portal/employer-orgs/${orgId}/transfer-patron`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Transfert refusé.");
      return;
    }
    void loadMembers();
    router.refresh();
  }

  async function revokeMember(userId: string) {
    setBusy(true);
    const res = await fetch(`/api/portal/employer-orgs/${orgId}/members`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, status: "REVOKED" }),
    });
    setBusy(false);
    if (!res.ok) return;
    void loadMembers();
    router.refresh();
  }

  async function setRole(userId: string, role: string) {
    setBusy(true);
    const res = await fetch(`/api/portal/employer-orgs/${orgId}/members`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, orgRole: role, status: "ACTIVE" }),
    });
    setBusy(false);
    if (!res.ok) return;
    void loadMembers();
    router.refresh();
  }

  const activeMembers = members.filter((m) => m.status === "ACTIVE" || m.status === "PENDING");

  async function createCoOwnerInvite() {
    setCoOwnerInviteBusy(true);
    setCoOwnerInviteUrl(null);
    const res = await fetch("/api/portal/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "EMPLOYER_CO_OWNER", employerOrgId: orgId }),
    });
    setCoOwnerInviteBusy(false);
    if (!res.ok) return;
    const data = (await res.json()) as { url?: string };
    if (data.url) setCoOwnerInviteUrl(data.url);
  }

  return (
    <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
      <h3 className="text-sm font-medium text-white">Gouvernance et accès</h3>

      {ownerUserId ? (
        <div className="rounded border border-white/10 bg-black/20 p-3 text-xs">
          <p className="text-[var(--scorp-muted)]">Inviter un co-patron (lien personnel)</p>
          <button
            type="button"
            className="mt-2 rounded border border-[var(--scorp-gold)]/40 px-2 py-1 text-white disabled:opacity-50"
            disabled={coOwnerInviteBusy}
            onClick={() => void createCoOwnerInvite()}
          >
            {coOwnerInviteBusy ? "…" : "Générer le lien co-patron"}
          </button>
          {coOwnerInviteUrl ? (
            <p className="mt-2 break-all font-mono text-[10px] text-amber-200/90">{coOwnerInviteUrl}</p>
          ) : null}
        </div>
      ) : null}

      <InputSuggestSection
        query={query}
        setQuery={setQuery}
        suggest={suggest}
        selectedUserId={selectedUserId}
        setSelectedUserId={setSelectedUserId}
      />

      <fieldset className="space-y-1 text-xs">
        <legend className="text-[var(--scorp-muted)]">Rôle</legend>
        {ROLE_OPTIONS.map((r) => (
          <label key={r.value} className="flex items-center gap-2 text-white/90">
            <input
              type="radio"
              name="govRole"
              checked={orgRole === r.value}
              onChange={() => setOrgRole(r.value)}
            />
            {r.label}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-wrap gap-1 text-[10px] text-[var(--scorp-muted)]">
        {preview.badges.map((b) => (
          <span key={b} className="rounded border border-white/10 px-1.5 py-0.5">
            {BADGE_SHORT[b] ?? b}
          </span>
        ))}
      </div>

      <button
        type="button"
        disabled={busy || !selectedUserId}
        className="rounded border border-[var(--scorp-gold)]/50 px-3 py-1.5 text-xs text-white disabled:opacity-50"
        onClick={() => void addMember()}
      >
        Ajouter en accès actif
      </button>
      {error ? <p className="text-xs text-red-300">{error}</p> : null}

      <ul className="space-y-2 text-xs">
        {activeMembers.map((m) => {
          const label = m.user.profile?.displayName ?? m.user.loginUsername ?? m.user.discordUsername ?? m.user.id;
          const isOwner = ownerId === m.user.id;
          return (
            <li key={m.id} className="rounded border border-white/10 p-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-white">
                  {label} · {m.orgRole}
                  {isOwner ? " (patron titulaire)" : ""} · {m.status}
                </span>
                <MemberActions
                  userId={m.user.id}
                  busy={busy}
                  onTransfer={() => void transferPatron(m.user.id)}
                  onRevoke={() => void revokeMember(m.user.id)}
                  onRole={(role) => void setRole(m.user.id, role)}
                  isOwner={isOwner}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function InputSuggestSection({
  query,
  setQuery,
  suggest,
  selectedUserId,
  setSelectedUserId,
}: {
  query: string;
  setQuery: (q: string) => void;
  suggest: SuggestRow[];
  selectedUserId: string;
  setSelectedUserId: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      <input
        className="scorp-field w-full text-sm"
        placeholder="Rechercher un compte portail…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {suggest.length > 0 ? (
        <ul className="max-h-40 overflow-y-auto rounded border border-white/10">
          {suggest.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className={`w-full px-2 py-1.5 text-left text-xs ${selectedUserId === s.id ? "bg-white/10 text-white" : "text-[var(--scorp-muted)]"}`}
                onClick={() => setSelectedUserId(s.id)}
              >
                {s.displayName}
                {s.loginUsername ? ` · ${s.loginUsername}` : ""}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function MemberActions({
  userId,
  busy,
  isOwner,
  onTransfer,
  onRevoke,
  onRole,
}: {
  userId: string;
  busy: boolean;
  isOwner: boolean;
  onTransfer: () => void;
  onRevoke: () => void;
  onRole: (role: string) => void;
}) {
  void userId;
  if (isOwner) return null;
  return (
    <div className="flex flex-wrap gap-1">
      <button type="button" disabled={busy} className="underline" onClick={onTransfer}>
        Transférer patron
      </button>
      <button type="button" disabled={busy} className="underline" onClick={() => onRole("CO_OWNER")}>
        Co-patron
      </button>
      <button type="button" disabled={busy} className="underline" onClick={() => onRole("MANAGER")}>
        Responsable
      </button>
      <button type="button" disabled={busy} className="text-red-300 underline" onClick={onRevoke}>
        Révoquer
      </button>
    </div>
  );
}
