"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { alignMatterOpenedToFirstPresence } from "@/app/actions";
import { MatterStatus, type CommisActBillingStatus } from "@khalandras/db-scorp";
import { commisPresenceLineBreakdown, formatCommisAmount } from "@/lib/commis/commis-billing";
import { formatWeekLabelFr, mondayOfWeekParis } from "@/lib/commis/commis-week";

type PresenceDto = {
  id: string;
  primaryPresenceId: string | null;
  startedAt: string;
  endedAt: string | null;
  location: string;
  unitOrAgency: string | null;
  agentPresent: string | null;
  actComparution: boolean;
  pleaStatus: CommisActBillingStatus;
  trialStatus: CommisActBillingStatus;
  notes: string | null;
  lawyerUser: {
    id: string;
    profile?: { displayName: string } | null;
    discordUsername: string;
  };
};

type StaffOption = { id: string; label: string };

const BILLING_OPTIONS: { value: CommisActBillingStatus; label: string }[] = [
  { value: "PENDING", label: "En attente" },
  { value: "YES", label: "Oui" },
  { value: "NO", label: "Non" },
];

function lawyerLabel(p: PresenceDto): string {
  return p.lawyerUser.profile?.displayName ?? p.lawyerUser.discordUsername;
}

function fmtLocal(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("fr-FR");
}

function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Props = {
  matterId: string;
  matterStatus: MatterStatus;
  matterClosedAt: string | null;
  highlightNew?: boolean;
  showBordereauLink?: boolean;
  staffOptions?: StaffOption[];
};

function bordereauWeekHint(status: MatterStatus, closedAtIso: string | null): string {
  if (status !== MatterStatus.CLOSED) {
    return "Comptabilisé à la clôture (semaine du jour de clôture, pas la date de présence).";
  }
  if (!closedAtIso) return "Dossier clôturé : confirmez la date de clôture dans le méta-dossier.";
  const d = new Date(closedAtIso);
  if (Number.isNaN(d.getTime())) return "Date de clôture invalide.";
  return `Semaine bordereau : ${formatWeekLabelFr(mondayOfWeekParis(d))}`;
}

export function CommisPresencesSection({
  matterId,
  matterStatus,
  matterClosedAt,
  highlightNew,
  showBordereauLink = false,
  staffOptions = [],
}: Props) {
  const [presences, setPresences] = useState<PresenceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [startedAt, setStartedAt] = useState(() => toLocalInputValue(new Date().toISOString()));
  const [agentPresent, setAgentPresent] = useState("");
  const [actComparution, setActComparution] = useState(true);
  const [createBusy, setCreateBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/matters/${matterId}/commis-presences`);
      if (!res.ok) throw new Error("load_failed");
      const data = (await res.json()) as { presences: PresenceDto[] };
      setPresences(data.presences);
    } catch {
      setError("Impossible de charger les présences.");
    } finally {
      setLoading(false);
    }
  }, [matterId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function createPresence(e: React.FormEvent) {
    e.preventDefault();
    setCreateBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/matters/${matterId}/commis-presences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startedAt: new Date(startedAt).toISOString(),
          agentPresent: agentPresent || null,
          actComparution,
        }),
      });
      if (!res.ok) throw new Error("create_failed");
      setAgentPresent("");
      await refresh();
    } catch {
      setError("Création impossible.");
    } finally {
      setCreateBusy(false);
    }
  }

  async function deletePresence(id: string) {
    if (!window.confirm("Supprimer cette présence ? Le bordereau sera recalculé.")) return;
    setSavingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/portal/commis-presences/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("delete_failed");
      await refresh();
    } catch {
      setError("Suppression impossible.");
    } finally {
      setSavingId(null);
    }
  }

  async function patchPresence(id: string, patch: Record<string, unknown>) {
    setSavingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/portal/commis-presences/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("patch_failed");
      await refresh();
    } catch {
      setError("Mise à jour impossible.");
    } finally {
      setSavingId(null);
    }
  }

  const sectionTitle = useMemo(() => "Présences commis", []);
  const bordereauHint = useMemo(
    () => bordereauWeekHint(matterStatus, matterClosedAt),
    [matterStatus, matterClosedAt],
  );

  const primaryActs = useMemo(
    () => presences.filter((p) => !p.primaryPresenceId),
    [presences],
  );

  const coByPrimary = useMemo(() => {
    const map = new Map<string, PresenceDto[]>();
    for (const p of presences) {
      if (!p.primaryPresenceId) continue;
      const list = map.get(p.primaryPresenceId) ?? [];
      list.push(p);
      map.set(p.primaryPresenceId, list);
    }
    return map;
  }, [presences]);

  async function addCoCounsel(primaryId: string, lawyerUserId: string) {
    setSavingId(primaryId);
    setError(null);
    try {
      const res = await fetch(`/api/portal/matters/${matterId}/commis-presences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryPresenceId: primaryId, lawyerUserId }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        const msg =
          j.error === "lawyer_already_on_act"
            ? "Cet avocat est déjà sur cet acte."
            : j.error === "invalid_primary"
              ? "Acte principal invalide."
              : j.error === "invalid_lawyer"
                ? "Avocat invalide."
                : "Ajout du co-commis impossible.";
        setError(msg);
        return;
      }
      await refresh();
    } catch {
      setError("Ajout du co-commis impossible.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="portal-card portal-card--holo space-y-4 p-4">
      <div>
        <p className="portal-signal-label">{sectionTitle}</p>
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">
          Les présences s&apos;agrègent au bordereau à la clôture du dossier.
          {showBordereauLink ? (
            <>
              {" "}
              <Link href="/portal/tools/commis-bordereau" className="scorp-link">
                Voir le bordereau
              </Link>
            </>
          ) : null}
        </p>
        {highlightNew ? (
          <p className="mt-1 text-xs text-[var(--scorp-gold)]">
            Une présence a été créée à l&apos;ouverture : vérifiez l&apos;heure et les actes (plea / procès).
          </p>
        ) : null}
        <form action={alignMatterOpenedToFirstPresence.bind(null, matterId)} className="mt-2">
          <button type="submit" className="text-xs scorp-link">
            Aligner date d&apos;ouverture sur la première présence
          </button>
        </form>
      </div>

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      <form onSubmit={createPresence} className="grid gap-3 text-sm sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-1">
          <span className="text-xs text-[var(--scorp-muted)]">Début</span>
          <input
            type="datetime-local"
            value={startedAt}
            onChange={(e) => setStartedAt(e.target.value)}
            required
          />
          <span className="text-[10px] text-[var(--scorp-muted)]">{bordereauHint}</span>
        </label>
        <p className="text-xs text-[var(--scorp-muted)] sm:col-span-2">Lieu : MRPD (fixe)</p>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs text-[var(--scorp-muted)]">Agent présent (liste à venir)</span>
          <input value={agentPresent} onChange={(e) => setAgentPresent(e.target.value)} placeholder="Nom agent LSPD" />
        </label>
        <label className="flex items-center gap-2 sm:col-span-2">
          <input
            type="checkbox"
            checked={actComparution}
            onChange={(e) => setActComparution(e.target.checked)}
          />
          <span>Déplacement / comparution (barème commis)</span>
        </label>
        <button
          type="submit"
          disabled={createBusy}
          className="scorp-btn-primary px-4 py-2 text-sm sm:col-span-2 sm:w-fit"
        >
          {createBusy ? "Enregistrement…" : "+ Nouvelle présence"}
        </button>
      </form>

      {loading ? (
        <p className="text-xs text-[var(--scorp-muted)]">Chargement…</p>
      ) : presences.length === 0 ? (
        <p className="text-xs text-[var(--scorp-gold)]">
          Aucune présence : même après clôture, le dossier ne génèrera pas de ligne. Ajoutez au moins
          un déplacement.
        </p>
      ) : (
        <ul className="space-y-3">
          {primaryActs.map((p) => (
            <PresenceActBlock
              key={p.id}
              primary={p}
              coCounsels={coByPrimary.get(p.id) ?? []}
              staffOptions={staffOptions}
              saving={savingId === p.id || (coByPrimary.get(p.id) ?? []).some((c) => savingId === c.id)}
              onPatch={(patch) => patchPresence(p.id, patch)}
              onDeletePrimary={() => deletePresence(p.id)}
              onDeleteCo={(id) => deletePresence(id)}
              onAddCoCounsel={(lawyerUserId) => addCoCounsel(p.id, lawyerUserId)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function PresenceActBlock({
  primary: p,
  coCounsels,
  staffOptions,
  saving,
  onPatch,
  onDeletePrimary,
  onDeleteCo,
  onAddCoCounsel,
}: {
  primary: PresenceDto;
  coCounsels: PresenceDto[];
  staffOptions: StaffOption[];
  saving: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
  onDeletePrimary: () => void;
  onDeleteCo: (id: string) => void;
  onAddCoCounsel: (lawyerUserId: string) => void;
}) {
  const lawyer = lawyerLabel(p);
  const groupIds = new Set([p.lawyerUser.id, ...coCounsels.map((c) => c.lawyerUser.id)]);
  const addableStaff = staffOptions.filter((o) => !groupIds.has(o.id));

  return (
    <li className="rounded border border-[var(--portal-border)] p-3 text-sm">
      <PresenceRow
        presence={p}
        saving={saving}
        lawyerLabel={lawyer}
        staffOptions={staffOptions}
        isPrimary
        onPatch={onPatch}
        onDelete={onDeletePrimary}
      />
      {coCounsels.length > 0 ? (
        <ul className="mt-2 space-y-1 border-l border-[var(--portal-border)] pl-3 text-xs text-[var(--scorp-muted)]">
          {coCounsels.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>Co-commis : {lawyerLabel(c)}</span>
              <button type="button" className="text-red-400/90" disabled={saving} onClick={() => onDeleteCo(c.id)}>
                Retirer
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {addableStaff.length > 0 ? (
        <label className="mt-3 flex flex-col gap-1 text-xs">
          <span className="text-[var(--scorp-muted)]">Ajouter un co-commis sur cet acte</span>
          <select
            className="max-w-xs"
            defaultValue=""
            disabled={saving}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              onAddCoCounsel(v);
              e.target.value = "";
            }}
          >
            <option value="">Choisir un avocat…</option>
            {addableStaff.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </li>
  );
}

function PresenceRow({
  presence: p,
  saving,
  lawyerLabel: lawyer,
  staffOptions,
  isPrimary,
  onPatch,
  onDelete,
}: {
  presence: PresenceDto;
  saving: boolean;
  lawyerLabel: string;
  staffOptions: StaffOption[];
  isPrimary: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [startedAt, setStartedAt] = useState(() => toLocalInputValue(p.startedAt));
  const [endedAt, setEndedAt] = useState(() => (p.endedAt ? toLocalInputValue(p.endedAt) : ""));
  const [agentPresent, setAgentPresent] = useState(p.agentPresent ?? "");
  const [actComparution, setActComparution] = useState(p.actComparution);
  const [notes, setNotes] = useState(p.notes ?? "");

  const breakdown = commisPresenceLineBreakdown({
    actComparution: p.actComparution,
    pleaStatus: p.pleaStatus,
    trialStatus: p.trialStatus,
  });

  function saveEdit() {
    onPatch({
      startedAt: new Date(startedAt).toISOString(),
      endedAt: endedAt ? new Date(endedAt).toISOString() : null,
      agentPresent: agentPresent || null,
      actComparution,
      notes: notes || null,
    });
    setEditing(false);
  }

  if (!isPrimary) return null;

  return (
    <>
      {!editing ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-white">{fmtLocal(p.startedAt)} · MRPD</h3>
            <div className="flex gap-2 text-xs">
              <button type="button" className="scorp-link" disabled={saving} onClick={() => setEditing(true)}>
                Modifier
              </button>
              <button type="button" className="text-red-400/90" disabled={saving} onClick={onDelete}>
                Supprimer
              </button>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-end gap-3">
            {staffOptions.length > 0 ? (
              <label className="flex flex-col gap-1 text-xs">
                <span className="text-[var(--scorp-muted)]">Avocat commis (principal)</span>
                <select
                  className="max-w-xs"
                  value={p.lawyerUser.id}
                  disabled={saving}
                  onChange={(e) => onPatch({ lawyerUserId: e.target.value })}
                >
                  {staffOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="text-xs text-[var(--scorp-muted)]">
                {lawyer}
                {p.agentPresent ? ` · ${p.agentPresent}` : ""}
              </p>
            )}
          </div>
        </>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-[var(--scorp-muted)]">Début</span>
            <input type="datetime-local" value={startedAt} onChange={(e) => setStartedAt(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-[var(--scorp-muted)]">Fin (optionnel)</span>
            <input type="datetime-local" value={endedAt} onChange={(e) => setEndedAt(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-xs sm:col-span-2">
            <span className="text-[var(--scorp-muted)]">Agent présent</span>
            <input value={agentPresent} onChange={(e) => setAgentPresent(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 sm:col-span-2 text-xs">
            <input
              type="checkbox"
              checked={actComparution}
              onChange={(e) => setActComparution(e.target.checked)}
            />
            Comparution (barème)
          </label>
          <label className="flex flex-col gap-1 text-xs sm:col-span-2">
            <span className="text-[var(--scorp-muted)]">Notes</span>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="button" className="scorp-btn-primary px-3 py-1 text-xs" disabled={saving} onClick={saveEdit}>
              Enregistrer
            </button>
            <button type="button" className="text-xs scorp-link" onClick={() => setEditing(false)}>
              Annuler
            </button>
          </div>
        </div>
      )}
      <p className="mt-2 text-xs">
        Montant indicatif barème :{" "}
        <span className="text-[var(--scorp-gold)]">{formatCommisAmount(breakdown.total)}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-4">
        <StatusSelect
          label="Plea"
          value={p.pleaStatus}
          disabled={saving}
          onChange={(v) => onPatch({ pleaStatus: v })}
        />
        <StatusSelect
          label="Procès"
          value={p.trialStatus}
          disabled={saving}
          onChange={(v) => onPatch({ trialStatus: v })}
        />
      </div>
    </>
  );
}

function StatusSelect({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: CommisActBillingStatus;
  disabled: boolean;
  onChange: (v: CommisActBillingStatus) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="text-[var(--scorp-muted)]">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as CommisActBillingStatus)}
        className="w-auto"
      >
        {BILLING_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}