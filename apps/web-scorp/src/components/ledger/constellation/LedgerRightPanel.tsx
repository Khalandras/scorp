"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  createLedgerGroup,
  createLedgerLink,
  createLedgerPerson,
  createLedgerPlace,
  createLedgerSighting,
  linkLedgerEntityToMatter,
  searchLedgerGraphNodes,
  searchMattersForLedger,
  upsertVehicle,
} from "@/app/actions";
import { parseNodeId } from "@/lib/ledger/ledger-graph";
import { allowedLinkKinds } from "@/lib/ledger/ledger-link-rules";
import {
  ledgerLinkKindLabels,
  ledgerNodeKindLabels,
} from "@/lib/ledger/ledger-graph-labels";
import type { LedgerGraphLink, LedgerGraphNode, LedgerLinkKind, LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import { ledgerEdgeCategoryLabels } from "@/lib/ledger/ledger-graph-labels";

export type PanelMode = "closed" | "inspect" | "createNode" | "createLink" | "createSighting";

type Props = {
  mode: PanelMode;
  inspectNode: LedgerGraphNode | null;
  linkNodeA: LedgerGraphNode | null;
  linkNodeB: LedgerGraphNode | null;
  graphNodes: LedgerGraphNode[];
  graphLinks: LedgerGraphLink[];
  sightingSeedNode: LedgerGraphNode | null;
  onPickLinkNode: (slot: "A" | "B", node: LedgerGraphNode | null) => void;
  onClose: () => void;
  onSaved: (focusNodeId?: string) => void;
  onOpenSighting: (node: LedgerGraphNode | null) => void;
  onSimulate: (nodeId: string) => void;
  canWrite: boolean;
};

const createableKinds: LedgerNodeKind[] = ["person", "vehicle", "place", "group"];

export function LedgerRightPanel({
  mode,
  inspectNode,
  linkNodeA,
  linkNodeB,
  graphNodes,
  graphLinks,
  sightingSeedNode,
  onPickLinkNode,
  onClose,
  onSaved,
  onOpenSighting,
  onSimulate,
  canWrite,
}: Props) {
  if (mode === "closed") return null;

  return (
    <aside className="ledger-constellation-drawer pointer-events-auto z-20 flex h-full w-full max-w-[22rem] shrink-0 flex-col border-l border-[var(--ledger-border)] bg-[color-mix(in_srgb,var(--ledger-surface)_94%,black)] shadow-2xl">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--ledger-border)] px-4 py-3">
        <p className="font-portal-mono text-xs text-[var(--ledger-accent)]">
          {mode === "inspect"
            ? "Fiche"
            : mode === "createNode"
              ? "Nouveau nœud"
              : mode === "createSighting"
                ? "Observation"
                : "Nouvelle connexion"}
        </p>
        <button type="button" onClick={onClose} className="ledger-btn px-2 py-0.5 text-xs">
          Fermer
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 text-sm">
        {canWrite ? <QuickParseBlock onSaved={onSaved} /> : null}
        {mode === "inspect" && inspectNode ? (
          <InspectView
            node={inspectNode}
            graphLinks={graphLinks}
            graphNodes={graphNodes}
            canWrite={canWrite}
            onOpenSighting={() => onOpenSighting(inspectNode)}
            onSaved={onSaved}
            onSimulate={() => onSimulate(inspectNode.id)}
          />
        ) : null}
        {mode === "createNode" && canWrite ? (
          <CreateNodeForm onSaved={onSaved} />
        ) : null}
        {mode === "createSighting" && canWrite ? (
          <CreateSightingForm seedNode={sightingSeedNode} graphNodes={graphNodes} onSaved={onSaved} />
        ) : null}
        {mode === "createLink" && canWrite ? (
          <CreateLinkForm
            linkNodeA={linkNodeA}
            linkNodeB={linkNodeB}
            graphNodes={graphNodes}
            onPickLinkNode={onPickLinkNode}
            onSaved={onSaved}
          />
        ) : null}
        {mode !== "inspect" && !canWrite ? (
          <p className="text-xs text-[var(--ledger-muted)]">Droit d'écriture requis.</p>
        ) : null}
      </div>
    </aside>
  );
}

function QuickParseBlock({ onSaved }: { onSaved: (focusNodeId?: string) => void }) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<{
    clauses: {
      subject: { draftLabel: string; ref: string; kind: LedgerNodeKind; id?: string };
      object: { draftLabel: string; ref: string; kind: LedgerNodeKind; id?: string };
      category: string;
      label: string;
      certainty: string;
    }[];
  } | null>(null);
  const [busy, setBusy] = useState(false);

  async function parsePreview(t: string) {
    const res = await fetch("/api/ledger/quick-parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: t }),
    });
    if (!res.ok) return null;
    return res.json() as Promise<{
      clauses: {
        subject: { draftLabel: string; ref: string; kind: LedgerNodeKind; id?: string };
        object: { draftLabel: string; ref: string; kind: LedgerNodeKind; id?: string };
        category: string;
        label: string;
        certainty: string;
      }[];
      warnings: string[];
    }>;
  }

  return (
    <div className="mb-6 border-b border-[var(--ledger-border)] pb-4">
      <p className="text-xs text-[var(--ledger-muted)]">Quick-Parse renseignement</p>
      <textarea
        className="mt-2 w-full text-xs"
        rows={3}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          void parsePreview(e.target.value).then(setPreview);
        }}
        placeholder="Ex. Marcus conduit la 82ABC123, vu au Vespucci…"
      />
      {preview?.clauses?.length ? (
        <ul className="mt-2 space-y-1 text-[10px]">
          {preview.clauses.map((c, i) => (
            <li key={i} className="rounded border border-[var(--ledger-border)] px-2 py-1">
              [{c.subject.draftLabel}] {c.label} [{c.object.draftLabel}] · {c.certainty}
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        disabled={busy || !text.trim()}
        className="ledger-btn mt-2 text-xs"
        onClick={async () => {
          setBusy(true);
          const p = await parsePreview(text);
          if (!p?.clauses.length) {
            setBusy(false);
            return;
          }
          const clauses = p.clauses.map((c) => ({
            subject: {
              ref: c.subject.ref as "existing" | "new",
              kind: c.subject.kind,
              id: c.subject.id,
              draftLabel: c.subject.draftLabel,
            },
            object: {
              ref: c.object.ref as "existing" | "new",
              kind: c.object.kind,
              id: c.object.id,
              draftLabel: c.object.draftLabel,
            },
            category: c.category,
            label: c.label,
            certainty: c.certainty as "CONFIRMED" | "RUMOR",
          }));
          const res = await fetch("/api/ledger/quick-parse-commit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clauses }),
          });
          setBusy(false);
          if (!res.ok) return;
          const data = (await res.json()) as { focusNodeKey?: string };
          setText("");
          setPreview(null);
          onSaved(data.focusNodeKey);
        }}
      >
        Valider le lot
      </button>
    </div>
  );
}

function InspectView({
  node,
  graphLinks,
  graphNodes,
  canWrite,
  onOpenSighting,
  onSaved,
  onSimulate,
}: {
  node: LedgerGraphNode;
  graphLinks: LedgerGraphLink[];
  graphNodes: LedgerGraphNode[];
  canWrite: boolean;
  onOpenSighting: () => void;
  onSaved: (focusNodeId?: string) => void;
  onSimulate: () => void;
}) {
  const parsed = parseNodeId(node.id);
  const canLinkMatter =
    canWrite && parsed && (parsed.kind === "person" || parsed.kind === "vehicle") && !node.meta.matterId;

  return (
    <div>
      <p className="font-portal-mono text-xs text-[var(--ledger-muted)]">
        {ledgerNodeKindLabels[node.kind]}
      </p>
      <h2 className="mt-2 font-display text-lg text-[var(--ledger-text)]">{node.label}</h2>
      <p className="mt-2 text-xs text-[var(--ledger-muted)]">
        Activité {Math.round(node.heat * 100)} %
        {node.meta.status ? ` · ${node.meta.status}` : ""}
        {node.meta.alertLevel && node.meta.alertLevel !== "NONE"
          ? ` · Alerte ${node.meta.alertLevel}`
          : ""}
      </p>
      {canWrite ? <NodeProfileEditor node={node} onSaved={onSaved} /> : null}
      <div className="mt-6 flex flex-col gap-2">
        {node.meta.href ? (
          <Link href={node.meta.href} className="ledger-btn text-center">
            Ouvrir la fiche
          </Link>
        ) : null}
        {node.kind === "matter" && node.meta.matterId ? (
          <Link
            href={`/portal/matters/${node.meta.matterId}`}
            className="text-[var(--ledger-accent)] hover:underline"
          >
            Portail dossier
          </Link>
        ) : null}
        {canWrite && parsed && ["person", "vehicle", "place"].includes(parsed.kind) ? (
          <button type="button" onClick={onOpenSighting} className="ledger-btn text-xs">
            Noter une observation
          </button>
        ) : null}
        <button type="button" onClick={onSimulate} className="ledger-btn text-xs">
          Simuler propagation
        </button>
      </div>
      {canLinkMatter && parsed && (parsed.kind === "person" || parsed.kind === "vehicle") ? (
        <MatterLinkForm entityKind={parsed.kind} entityId={parsed.id} onSaved={onSaved} />
      ) : null}
      <ConnectionsByCategory
        nodeId={node.id}
        links={graphLinks}
        nodes={graphNodes}
        canWrite={canWrite}
        onSaved={onSaved}
      />
    </div>
  );
}

function NodeProfileEditor({
  node,
  onSaved,
}: {
  node: LedgerGraphNode;
  onSaved: (focusNodeId?: string) => void;
}) {
  const [alertLevel, setAlertLevel] = useState(node.meta.alertLevel ?? "NONE");
  const [territoryEnabled, setTerritoryEnabled] = useState(Boolean(node.meta.territoryEnabled));
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const res = await fetch(`/api/ledger/nodes/${encodeURIComponent(node.id)}/profile`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        alertLevel,
        territoryEnabled,
        territoryColor: node.meta.territoryColor,
      }),
    });
    setBusy(false);
    if (!res.ok) return;
    onSaved(node.id);
  }

  return (
    <div className="mt-4 space-y-2 border-t border-[var(--ledger-border)] pt-3 text-xs">
      <p className="text-[var(--ledger-muted)]">Profil neural</p>
      <label className="block">
        Alerte
        <select
          className="mt-1 w-full font-mono text-xs"
          value={alertLevel}
          onChange={(e) => setAlertLevel(e.target.value as "NONE" | "WATCH" | "CRITICAL")}
        >
          <option value="NONE">Aucune</option>
          <option value="WATCH">Surveillance</option>
          <option value="CRITICAL">Critique</option>
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={territoryEnabled}
          onChange={(e) => setTerritoryEnabled(e.target.checked)}
        />
        Territoire sur la carte
      </label>
      {(node.meta.linkedMatterId || node.meta.linkedOrganizationId) && (
        <p className="text-[10px] text-[var(--ledger-muted)]">
          {node.meta.linkedMatterId ? `Matter ${node.meta.linkedMatterId}` : ""}
          {node.meta.linkedOrganizationId ? ` · Org ${node.meta.linkedOrganizationId}` : ""}
        </p>
      )}
      <button type="button" disabled={busy} className="ledger-btn w-full text-[10px]" onClick={() => void save()}>
        {busy ? "Enregistrement…" : "Mettre à jour le profil"}
      </button>
    </div>
  );
}

function ConnectionsByCategory({
  nodeId,
  links,
  nodes,
  canWrite,
  onSaved,
}: {
  nodeId: string;
  links: LedgerGraphLink[];
  nodes: LedgerGraphNode[];
  canWrite: boolean;
  onSaved: (focusNodeId?: string) => void;
}) {
  const related = links.filter((l) => l.source === nodeId || l.target === nodeId);
  if (related.length === 0) return null;
  const byCat = new Map<string, LedgerGraphLink[]>();
  for (const l of related) {
    const arr = byCat.get(l.category) ?? [];
    arr.push(l);
    byCat.set(l.category, arr);
  }
  const labelById = new Map(nodes.map((n) => [n.id, n.label]));
  return (
    <div className="mt-8 border-t border-[var(--ledger-border)] pt-4">
      <p className="text-xs text-[var(--ledger-muted)]">Connexions</p>
      {[...byCat.entries()].map(([cat, rows]) => (
        <div key={cat} className="mt-3">
          <p className="text-[10px] uppercase text-[var(--ledger-accent)]">
            {ledgerEdgeCategoryLabels[cat as keyof typeof ledgerEdgeCategoryLabels] ?? cat}
          </p>
          <ul className="mt-1 space-y-1 text-xs">
            {rows.map((l) => {
              const other = l.source === nodeId ? l.target : l.source;
              return (
                <li key={l.id} className="flex flex-col gap-1">
                  <div className="flex justify-between gap-2">
                    <span>
                      {labelById.get(other) ?? other}
                      {l.label ? ` · ${l.label}` : ""}
                      {l.observationCount > 1 ? ` ×${l.observationCount}` : ""}
                    </span>
                    <span className="text-[10px] text-[var(--ledger-muted)]">{l.certainty}</span>
                  </div>
                  {canWrite && l.id.startsWith("edge:") ? (
                    <LinkObservationAppend edgeCompositeId={l.id} onSaved={onSaved} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {canWrite ? (
        <p className="mt-2 text-[10px] text-[var(--ledger-muted)]">Shift+clic sur la carte pour créer un lien.</p>
      ) : null}
    </div>
  );
}

function LinkObservationAppend({
  edgeCompositeId,
  onSaved,
}: {
  edgeCompositeId: string;
  onSaved: (focusNodeId?: string) => void;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const edgeId = edgeCompositeId.slice("edge:".length);

  async function submit() {
    if (!note.trim()) return;
    setBusy(true);
    const res = await fetch(`/api/ledger/edges/${edgeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ appendObservation: { note: note.trim() } }),
    });
    setBusy(false);
    if (!res.ok) return;
    setNote("");
    onSaved();
  }

  return (
    <div className="flex gap-1">
      <input
        className="min-w-0 flex-1 font-mono text-[10px]"
        placeholder="+ observation…"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <button type="button" disabled={busy || !note.trim()} className="ledger-btn px-1 text-[10px]" onClick={() => void submit()}>
        +
      </button>
    </div>
  );
}

function MatterLinkForm({
  entityKind,
  entityId,
  onSaved,
}: {
  entityKind: "person" | "vehicle";
  entityId: string;
  onSaved: (focusNodeId?: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [matters, setMatters] = useState<{ id: string; number: string; title: string }[]>([]);
  const [matterId, setMatterId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onQuery = (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setMatters([]);
      return;
    }
    void searchMattersForLedger(value.trim()).then(setMatters);
  };

  const submit = () => {
    if (!matterId) return;
    setError(null);
    const formData = new FormData();
    formData.set("matterId", matterId);
    formData.set("entityKind", entityKind);
    formData.set("entityId", entityId);
    start(async () => {
      const result = await linkLedgerEntityToMatter(formData);
      if (!result.ok) {
        setError(result.error ?? "Échec");
        return;
      }
      onSaved(result.focusNodeId);
    });
  };

  return (
    <div className="mt-8 border-t border-[var(--ledger-border)] pt-4">
      <p className="text-xs text-[var(--ledger-muted)]">Lier à un dossier</p>
      <input
        type="search"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        placeholder="Numéro ou titre…"
        className="mt-2 w-full font-mono text-xs"
      />
      {matters.length > 0 ? (
        <ul className="mt-1 max-h-28 overflow-y-auto border border-[var(--ledger-border)]">
          {matters.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className={`w-full px-2 py-1 text-left text-xs hover:bg-[color-mix(in_srgb,var(--ledger-accent)_10%,transparent)] ${
                  matterId === m.id ? "text-[var(--ledger-accent)]" : ""
                }`}
                onClick={() => setMatterId(m.id)}
              >
                {m.number} · {m.title}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="mt-2 text-xs text-[var(--ledger-accent)]">{error}</p> : null}
      <button
        type="button"
        disabled={pending || !matterId}
        onClick={submit}
        className="ledger-btn mt-3 w-full text-xs"
      >
        {pending ? "Liaison…" : "Lier le dossier"}
      </button>
    </div>
  );
}

function CreateSightingForm({
  seedNode,
  graphNodes,
  onSaved,
}: {
  seedNode: LedgerGraphNode | null;
  graphNodes: LedgerGraphNode[];
  onSaved: (focusNodeId?: string) => void;
}) {
  const seed = seedNode ? parseNodeId(seedNode.id) : null;
  const [personId, setPersonId] = useState(
    seed?.kind === "person" ? seed.id : "",
  );
  const [vehicleId, setVehicleId] = useState(
    seed?.kind === "vehicle" ? seed.id : "",
  );
  const [placeId, setPlaceId] = useState(seed?.kind === "place" ? seed.id : "");
  const [relatedPersonId, setRelatedPersonId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = (formData: FormData) => {
    setError(null);
    if (personId) formData.set("personId", personId);
    if (vehicleId) formData.set("vehicleId", vehicleId);
    if (placeId) formData.set("placeId", placeId);
    if (relatedPersonId) formData.set("relatedPersonId", relatedPersonId);
    start(async () => {
      const result = await createLedgerSighting(formData);
      if (!result.ok) {
        setError(result.error ?? "Échec");
        return;
      }
      onSaved(result.focusNodeId);
    });
  };

  const anchorLabel = seedNode
    ? `${ledgerNodeKindLabels[seedNode.kind]} · ${seedNode.label}`
    : null;

  return (
    <form action={submit} className="space-y-4">
      {anchorLabel ? (
        <p className="text-xs text-[var(--ledger-muted)]">
          Ancre : <span className="text-[var(--ledger-text)]">{anchorLabel}</span>
        </p>
      ) : (
        <p className="text-xs text-[var(--ledger-muted)]">
          Choisis au moins une entité (personne, véhicule ou lieu).
        </p>
      )}

      {!seed || seed.kind !== "person" ? (
        <EntityPick
          label="Personne"
          kind="person"
          value={personId}
          graphNodes={graphNodes}
          onPick={setPersonId}
        />
      ) : (
        <input type="hidden" name="personId" value={personId} />
      )}
      {!seed || seed.kind !== "vehicle" ? (
        <EntityPick
          label="Véhicule"
          kind="vehicle"
          value={vehicleId}
          graphNodes={graphNodes}
          onPick={setVehicleId}
        />
      ) : (
        <input type="hidden" name="vehicleId" value={vehicleId} />
      )}
      {!seed || seed.kind !== "place" ? (
        <EntityPick
          label="Lieu"
          kind="place"
          value={placeId}
          graphNodes={graphNodes}
          onPick={setPlaceId}
        />
      ) : (
        <input type="hidden" name="placeId" value={placeId} />
      )}

      <EntityPick
        label="Autre personne (optionnel)"
        kind="person"
        value={relatedPersonId}
        graphNodes={graphNodes}
        onPick={setRelatedPersonId}
        optional
      />

      <label className="block text-xs text-[var(--ledger-muted)]">
        Description
        <textarea name="freeText" required rows={4} className="mt-1 w-full" placeholder="Vu à…" />
      </label>
      <label className="block text-xs text-[var(--ledger-muted)]">
        Date (optionnel)
        <input type="datetime-local" name="occurredAt" className="mt-1 w-full font-mono text-xs" />
      </label>

      {error ? <p className="text-xs text-[var(--ledger-accent)]">{error}</p> : null}

      <button type="submit" disabled={pending} className="ledger-btn w-full text-xs">
        {pending ? "Enregistrement…" : "Enregistrer l'observation"}
      </button>
    </form>
  );
}

function EntityPick({
  label,
  kind,
  value,
  graphNodes,
  onPick,
  optional = false,
}: {
  label: string;
  kind: LedgerNodeKind;
  value: string;
  graphNodes: LedgerGraphNode[];
  onPick: (rawId: string) => void;
  optional?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<{ id: string; label: string }[]>([]);

  const filtered = graphNodes.filter((n) => n.kind === kind);
  const local = query.trim()
    ? filtered.filter((n) => n.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8)
    : filtered.slice(0, 8);

  const onQuery = (v: string) => {
    setQuery(v);
    if (v.trim().length < 2) {
      setRemote([]);
      return;
    }
    void searchLedgerGraphNodes(v.trim()).then((rows) => {
      setRemote(rows.filter((r) => r.kind === kind).map((r) => ({ id: r.id.split(":")[1] ?? "", label: r.label })));
    });
  };

  const selected = value
    ? graphNodes.find((n) => n.id === `${kind}:${value}`)?.label ?? value
    : null;

  return (
    <div className="rounded border border-[var(--ledger-border)] px-2 py-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[var(--ledger-muted)]">
          {label}
          {optional ? " (optionnel)" : ""}
        </span>
        {value ? (
          <button type="button" className="text-[10px] text-[var(--ledger-accent)]" onClick={() => onPick("")}>
            Effacer
          </button>
        ) : null}
      </div>
      {selected ? <p className="mt-1 text-[var(--ledger-text)]">{selected}</p> : null}
      <input
        type="search"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        placeholder="Rechercher…"
        className="mt-2 w-full font-mono text-xs"
      />
      {(local.length > 0 || remote.length > 0) && query.trim() ? (
        <ul className="mt-1 max-h-24 overflow-y-auto border border-[var(--ledger-border)]">
          {(remote.length > 0 ? remote : local.map((n) => ({ id: n.id.split(":")[1] ?? "", label: n.label }))).map(
            (row) => (
              <li key={row.id}>
                <button
                  type="button"
                  className="w-full px-2 py-1 text-left hover:bg-[color-mix(in_srgb,var(--ledger-accent)_10%,transparent)]"
                  onClick={() => {
                    onPick(row.id);
                    setQuery("");
                    setRemote([]);
                  }}
                >
                  {row.label}
                </button>
              </li>
            ),
          )}
        </ul>
      ) : null}
    </div>
  );
}

function CreateNodeForm({ onSaved }: { onSaved: (focusNodeId?: string) => void }) {
  const [kind, setKind] = useState<LedgerNodeKind>("vehicle");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = (formData: FormData) => {
    setError(null);
    start(async () => {
      let result;
      if (kind === "person") result = await createLedgerPerson(formData);
      else if (kind === "vehicle") result = await upsertVehicle(formData);
      else if (kind === "place") result = await createLedgerPlace(formData);
      else result = await createLedgerGroup(formData);

      if (!result.ok) {
        setError(result.error ?? "Échec");
        return;
      }
      onSaved(result.focusNodeId);
    });
  };

  return (
    <form action={submit} className="space-y-4">
      <label className="block text-xs text-[var(--ledger-muted)]">
        Type
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as LedgerNodeKind)}
          className="mt-1 w-full font-mono text-xs"
        >
          {createableKinds.map((k) => (
            <option key={k} value={k}>
              {ledgerNodeKindLabels[k]}
            </option>
          ))}
        </select>
      </label>

      {kind === "person" ? (
        <>
          <label className="block text-xs text-[var(--ledger-muted)]">
            Nom
            <input name="displayName" required className="mt-1 w-full" />
          </label>
          <label className="block text-xs text-[var(--ledger-muted)]">
            Alias (virgules)
            <input name="aliases" className="mt-1 w-full" />
          </label>
        </>
      ) : null}

      {kind === "vehicle" ? (
        <>
          <label className="block text-xs text-[var(--ledger-muted)]">
            Plaque
            <input name="plate" required className="mt-1 w-full font-mono" />
          </label>
          <label className="block text-xs text-[var(--ledger-muted)]">
            Modèle
            <input name="model" className="mt-1 w-full" />
          </label>
          <label className="block text-xs text-[var(--ledger-muted)]">
            Couleur
            <input name="color" className="mt-1 w-full" />
          </label>
        </>
      ) : null}

      {kind === "place" ? (
        <label className="block text-xs text-[var(--ledger-muted)]">
          Libellé
          <input name="label" required className="mt-1 w-full" />
        </label>
      ) : null}

      {kind === "group" ? (
        <>
          <label className="block text-xs text-[var(--ledger-muted)]">
            Nom
            <input name="name" required className="mt-1 w-full" />
          </label>
          <label className="block text-xs text-[var(--ledger-muted)]">
            Nature (optionnel)
            <input name="groupKind" className="mt-1 w-full" />
          </label>
        </>
      ) : null}

      {error ? <p className="text-xs text-[var(--ledger-accent)]">{error}</p> : null}

      <button type="submit" disabled={pending} className="ledger-btn w-full text-xs">
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}

function CreateLinkForm({
  linkNodeA,
  linkNodeB,
  graphNodes,
  onPickLinkNode,
  onSaved,
}: {
  linkNodeA: LedgerGraphNode | null;
  linkNodeB: LedgerGraphNode | null;
  graphNodes: LedgerGraphNode[];
  onPickLinkNode: (slot: "A" | "B", node: LedgerGraphNode | null) => void;
  onSaved: (focusNodeId?: string) => void;
}) {
  const [linkKind, setLinkKind] = useState<LedgerLinkKind | "">("");
  const [freeText, setFreeText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const kinds = useMemo(() => {
    if (!linkNodeA || !linkNodeB) return [];
    return allowedLinkKinds(linkNodeA, linkNodeB);
  }, [linkNodeA, linkNodeB]);

  const ready = linkNodeA && linkNodeB && kinds.length > 0;
  const sameNode = linkNodeA && linkNodeB && linkNodeA.id === linkNodeB.id;

  const submit = (formData: FormData) => {
    if (!linkNodeA || !linkNodeB || !linkKind) return;
    setError(null);
    start(async () => {
      formData.set("sourceId", linkNodeA.id);
      formData.set("targetId", linkNodeB.id);
      formData.set("linkKind", linkKind);
      formData.set("freeText", freeText);
      const result = await createLedgerLink(formData);
      if (!result.ok) {
        setError(result.error ?? "Échec");
        return;
      }
      onSaved(result.focusNodeId);
      setFreeText("");
      setLinkKind("");
    });
  };

  return (
    <div>
      <p className="text-xs text-[var(--ledger-muted)]">
        Clique sur la carte ou cherche ci-dessous (A puis B).
      </p>

      <ul className="mt-3 space-y-3 text-xs">
        <NodePickField
          slot="A"
          label="A"
          selected={linkNodeA}
          graphNodes={graphNodes}
          onPick={(n) => onPickLinkNode("A", n)}
        />
        <NodePickField
          slot="B"
          label="B"
          selected={linkNodeB}
          graphNodes={graphNodes}
          onPick={(n) => onPickLinkNode("B", n)}
        />
      </ul>

      {ready ? (
        <form action={submit} className="mt-4 space-y-3">
          <label className="block text-xs text-[var(--ledger-muted)]">
            Type de lien
            <select
              value={linkKind}
              onChange={(e) => setLinkKind(e.target.value as LedgerLinkKind)}
              required
              className="mt-1 w-full font-mono text-xs"
            >
              <option value="">Choisir…</option>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {ledgerLinkKindLabels[k]}
                </option>
              ))}
            </select>
          </label>

          {linkKind === "co_sighting" ? (
            <label className="block text-xs text-[var(--ledger-muted)]">
              Observation
              <textarea
                name="freeText"
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                required
                rows={4}
                className="mt-1 w-full"
                placeholder="Vu à…"
              />
            </label>
          ) : null}

          {error ? <p className="text-xs text-[var(--ledger-accent)]">{error}</p> : null}

          <button type="submit" disabled={pending || !linkKind} className="ledger-btn w-full text-xs">
            {pending ? "Enregistrement…" : "Créer le lien"}
          </button>
        </form>
      ) : (
        <p className="mt-4 text-xs text-[var(--ledger-muted)]">
          {sameNode
            ? "Choisis deux nœuds différents."
            : linkNodeA && linkNodeB && kinds.length === 0
              ? "Types de lien non disponibles pour cette paire."
              : "Sélectionne encore un nœud."}
        </p>
      )}
    </div>
  );
}

function NodePickField({
  slot,
  label,
  selected,
  graphNodes,
  onPick,
}: {
  slot: "A" | "B";
  label: string;
  selected: LedgerGraphNode | null;
  graphNodes: LedgerGraphNode[];
  onPick: (node: LedgerGraphNode | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<LedgerGraphNode[]>([]);

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return graphNodes.slice(0, 12);
    return graphNodes
      .filter(
        (n) =>
          n.label.toLowerCase().includes(q) ||
          ledgerNodeKindLabels[n.kind].toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [graphNodes, query]);

  const showRemote = query.trim().length >= 2 && localMatches.length < 3;

  const onQuery = (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setRemote([]);
      return;
    }
    void searchLedgerGraphNodes(value.trim()).then((rows) => {
      setRemote(
        rows.map((r) => ({
          id: r.id,
          kind: r.kind,
          label: r.label,
          heat: 0.3,
          meta: {},
        })),
      );
    });
  };

  const options = showRemote && remote.length > 0 ? remote : localMatches;

  return (
    <li className="rounded border border-[var(--ledger-border)] px-2 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[var(--ledger-muted)]">{label}</span>
        {selected ? (
          <button
            type="button"
            className="text-[10px] text-[var(--ledger-accent)]"
            onClick={() => onPick(null)}
          >
            Effacer
          </button>
        ) : null}
      </div>
      {selected ? (
        <p className="mt-1">
          {ledgerNodeKindLabels[selected.kind]} · {selected.label}
        </p>
      ) : (
        <p className="mt-1 text-[var(--ledger-muted)]">en attente</p>
      )}
      <input
        type="search"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        placeholder={`Rechercher nœud ${slot}…`}
        className="mt-2 w-full font-mono text-xs"
      />
      {query.trim() ? (
        <ul className="mt-1 max-h-32 overflow-y-auto border border-[var(--ledger-border)]">
          {options.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className="w-full px-2 py-1 text-left hover:bg-[color-mix(in_srgb,var(--ledger-accent)_10%,transparent)]"
                onClick={() => {
                  onPick(n);
                  setQuery("");
                  setRemote([]);
                }}
              >
                <span className="text-[var(--ledger-muted)]">{ledgerNodeKindLabels[n.kind]}</span>{" "}
                {n.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}
