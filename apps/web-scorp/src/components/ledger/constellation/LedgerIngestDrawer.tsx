"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LedgerKindGlyph } from "@/components/ledger/icons/LedgerKindGlyph";
import { ledgerEdgeCategoryLabels } from "@/lib/ledger/ledger-graph-labels";
import { ledgerNodeKindLabels } from "@/lib/ledger/ledger-graph-labels";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import type { OrganicAmbiguity, OrganicEntity, OrganicLink } from "@/lib/ledger/organic-parse";
import type { QuickParseClause } from "@/lib/ledger/quick-parse";

type Tab = "organic" | "manual";

type ParsePayload = {
  clauses: QuickParseClause[];
  organicEntities?: OrganicEntity[];
  organicLinks?: OrganicLink[];
  ambiguities?: OrganicAmbiguity[];
  warnings: string[];
};

export function LedgerIngestDrawer({
  onClose,
  onInjected,
  onManualNode,
  onManualLink,
  onManualSighting,
}: {
  onClose: () => void;
  onInjected: (result: { focusNodeKey?: string; createdNodeKeys?: string[] }) => void;
  onManualNode: () => void;
  onManualLink: () => void;
  onManualSighting: () => void;
}) {
  const [tab, setTab] = useState<Tab>("organic");
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ParsePayload | null>(null);
  const [entities, setEntities] = useState<OrganicEntity[]>([]);
  const [links, setLinks] = useState<OrganicLink[]>([]);
  const [clauses, setClauses] = useState<QuickParseClause[]>([]);
  const [busy, setBusy] = useState(false);
  const parseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runParse = useCallback(async (t: string) => {
    if (!t.trim()) {
      setPreview(null);
      setEntities([]);
      setLinks([]);
      setClauses([]);
      return;
    }
    const res = await fetch("/api/ledger/quick-parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: t }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as ParsePayload;
    setPreview(data);
    setEntities(data.organicEntities ?? []);
    setLinks(data.organicLinks ?? []);
    setClauses(data.clauses ?? []);
  }, []);

  useEffect(() => {
    if (parseTimer.current) clearTimeout(parseTimer.current);
    parseTimer.current = setTimeout(() => void runParse(text), 180);
    return () => {
      if (parseTimer.current) clearTimeout(parseTimer.current);
    };
  }, [text, runParse]);

  function assignAmbiguityKind(amb: OrganicAmbiguity, kind: LedgerNodeKind) {
    setEntities((prev) =>
      prev.map((e) =>
        e.localId === amb.localId ? { ...e, kind, status: "new" as const, ref: "new" as const } : e,
      ),
    );
  }

  function removeEntity(localId: string) {
    setEntities((prev) => prev.filter((e) => e.localId !== localId));
    setLinks((prev) => prev.filter((l) => l.fromLocalId !== localId && l.toLocalId !== localId));
  }

  function attachVehicle(localId: string, nodeKey: string, label: string) {
    const id = nodeKey.split(":")[1];
    setEntities((prev) =>
      prev.map((e) =>
        e.localId === localId
          ? { ...e, ref: "existing", id, draftLabel: label, status: "existing" as const }
          : e,
      ),
    );
  }

  async function inject() {
    const activeClauses =
      clauses.length > 0
        ? clauses
        : links
            .map((l) => {
              const subject = entities.find((e) => e.localId === l.fromLocalId);
              const object = entities.find((e) => e.localId === l.toLocalId);
              if (!subject || !object || subject.kind === "unknown" || object.kind === "unknown") {
                return null;
              }
              const subKind = subject.kind;
              const objKind = object.kind;
              const row: QuickParseClause = {
                subject: {
                  ref: subject.ref,
                  kind: subKind,
                  id: subject.id,
                  draftLabel: subject.draftLabel,
                },
                object: {
                  ref: object.ref,
                  kind: objKind,
                  id: object.id,
                  draftLabel: object.draftLabel,
                },
                category: l.category,
                label: l.label,
                certainty: l.certainty,
              };
              return row;
            })
            .filter((c): c is QuickParseClause => c !== null);

    if (!activeClauses.length) return;
    setBusy(true);
    const res = await fetch("/api/ledger/quick-parse-commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clauses: activeClauses }),
    });
    setBusy(false);
    if (!res.ok) return;
    const data = (await res.json()) as { focusNodeKey?: string; createdNodeKeys?: string[] };
    setText("");
    setPreview(null);
    setEntities([]);
    setLinks([]);
    setClauses([]);
    onInjected(data);
  }

  const entityById = (id: string) => entities.find((e) => e.localId === id);

  return (
    <div
      className="ledger-constellation-drawer-overlay ledger-constellation-drawer--sheet"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
    <aside
      className="ledger-constellation-drawer flex h-full w-full max-w-[24rem] flex-col border-l border-[var(--ledger-border)] bg-[color-mix(in_srgb,var(--ledger-surface)_92%,black)] shadow-2xl backdrop-blur-md lg:h-full lg:max-h-none"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-[var(--ledger-border)] px-4 py-3">
        <p className="font-portal-mono text-xs uppercase tracking-wider text-[var(--ledger-accent)]">
          Nouvelle entrée
        </p>
        <button
          type="button"
          className="ledger-btn min-h-[40px] min-w-[40px] px-2 text-lg leading-none"
          onClick={onClose}
          aria-label="Fermer"
        >
          ×
        </button>
      </div>

      <div className="flex border-b border-[var(--ledger-border)] text-xs">
        <button
          type="button"
          className={`flex-1 px-3 py-2 ${tab === "organic" ? "text-[var(--ledger-accent)]" : "text-[var(--ledger-muted)]"}`}
          onClick={() => setTab("organic")}
        >
          Saisie Organique
        </button>
        <button
          type="button"
          className={`flex-1 px-3 py-2 ${tab === "manual" ? "text-[var(--ledger-accent)]" : "text-[var(--ledger-muted)]"}`}
          onClick={() => setTab("manual")}
        >
          Manuel
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {tab === "organic" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3">
            <textarea
              className="min-h-[6rem] w-full rounded border border-[var(--ledger-border)] bg-black/30 px-2 py-2 font-mono text-xs text-[var(--ledger-text)]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ex. Zachary Sinclair en Pigalle noir au Cabinet"
            />
            {preview?.warnings?.length ? (
              <ul className="mt-2 text-[10px] text-amber-200/80">
                {preview.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            ) : null}

            {entities.length > 0 ? (
              <section className="mt-4">
                <p className="font-portal-mono text-[10px] uppercase tracking-wider text-[var(--ledger-muted)]">
                  Entités détectées
                </p>
                <ul className="mt-2 space-y-2">
                  {entities
                    .filter((e) => e.kind !== "unknown")
                    .map((e) => (
                      <li
                        key={e.localId}
                        className="flex flex-wrap items-center gap-2 rounded border border-[var(--ledger-border)] px-2 py-1.5 text-[10px]"
                      >
                        <LedgerKindGlyph
                          kind={e.kind === "unknown" ? "person" : e.kind}
                          size={12}
                          style={{ color: `var(--ledger-node-${e.kind === "unknown" ? "person" : e.kind})` }}
                        />
                        <span>{e.draftLabel}</span>
                        <StatusBadge status={e.status} />
                        {e.kind !== "unknown" ? (
                          <KindPicker
                            kind={e.kind}
                            onKind={(kind) =>
                              setEntities((prev) =>
                                prev.map((x) => (x.localId === e.localId ? { ...x, kind } : x)),
                              )
                            }
                          />
                        ) : null}
                        {e.mergeCandidates?.length ? (
                          <select
                            className="ledger-btn max-w-[9rem] text-[9px]"
                            defaultValue=""
                            onChange={(ev) => {
                              const v = ev.target.value;
                              if (!v) return;
                              const c = e.mergeCandidates!.find((m) => m.nodeKey === v);
                              if (c) attachVehicle(e.localId, c.nodeKey, c.label);
                            }}
                          >
                            <option value="">Rattacher à…</option>
                            {e.mergeCandidates.map((m) => (
                              <option key={m.nodeKey} value={m.nodeKey}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        ) : null}
                        <button type="button" className="text-red-400" onClick={() => removeEntity(e.localId)}>
                          ×
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            ) : null}

            {preview?.ambiguities?.length ? (
              <section className="mt-4 space-y-2">
                {preview.ambiguities.map((amb) => (
                  <div
                    key={amb.localId}
                    className="rounded border border-amber-500/40 bg-amber-950/20 px-2 py-2 text-[10px]"
                  >
                    <p>Type à confirmer : {amb.segment}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {(["person", "vehicle", "group", "place"] as const).map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          className="ledger-btn px-1.5 py-0.5"
                          onClick={() => assignAmbiguityKind(amb, kind)}
                        >
                          {ledgerNodeKindLabels[kind]}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="ledger-btn px-1.5 py-0.5"
                        onClick={() => removeEntity(amb.localId)}
                      >
                        Ignorer
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            ) : null}

            {links.length > 0 ? (
              <section className="mt-4 pb-4">
                <p className="font-portal-mono text-[10px] uppercase tracking-wider text-[var(--ledger-muted)]">
                  Liens déduits
                </p>
                <ul className="mt-2 space-y-2">
                  {links.map((l) => {
                    const from = entityById(l.fromLocalId);
                    const to = entityById(l.toLocalId);
                    if (!from || !to) return null;
                    return (
                      <li key={l.localId} className="flex flex-wrap items-center gap-1 text-[10px]">
                        <span>{from.draftLabel}</span>
                        <span className="text-[var(--ledger-muted)]">──[</span>
                        <input
                          className="w-20 bg-transparent"
                          value={l.label}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((x) =>
                                x.localId === l.localId ? { ...x, label: e.target.value } : x,
                              ),
                            )
                          }
                        />
                        <span className="text-[var(--ledger-muted)]">]──▶</span>
                        <span>{to.draftLabel}</span>
                        <span className="text-[9px] text-[var(--ledger-muted)]">
                          {ledgerEdgeCategoryLabels[l.category]}
                        </span>
                        <button
                          type="button"
                          className="text-red-400"
                          onClick={() => setLinks((prev) => prev.filter((x) => x.localId !== l.localId))}
                        >
                          ×
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-2 px-4 py-6 text-xs text-[var(--ledger-muted)]">
            <p>Création sans langage naturel :</p>
            <button
              type="button"
              className="ledger-btn min-h-[40px] w-full text-left"
              onClick={() => {
                onClose();
                onManualNode();
              }}
            >
              Nouveau nœud
            </button>
            <button
              type="button"
              className="ledger-btn min-h-[40px] w-full text-left"
              onClick={() => {
                onClose();
                onManualLink();
              }}
            >
              Nouvelle connexion
            </button>
            <button
              type="button"
              className="ledger-btn min-h-[40px] w-full text-left"
              onClick={() => {
                onClose();
                onManualSighting();
              }}
            >
              Observation terrain
            </button>
          </div>
        )}
      </div>

      {tab === "organic" ? (
        <div className="border-t border-[var(--ledger-border)] p-4">
          <button
            type="button"
            disabled={busy || (clauses.length === 0 && links.length === 0)}
            className="ledger-btn min-h-[44px] w-full border border-[var(--ledger-accent)]/50 bg-[color-mix(in_srgb,var(--ledger-accent)_18%,transparent)] py-2 text-xs font-medium text-[var(--ledger-accent)]"
            onClick={() => void inject()}
          >
            Injecter dans le Cortex
          </button>
        </div>
      ) : null}
    </aside>
    </div>
  );
}

function StatusBadge({ status }: { status: OrganicEntity["status"] }) {
  if (status === "existing") {
    return <span className="rounded bg-emerald-950/50 px-1.5 text-emerald-300">Existant</span>;
  }
  if (status === "new_no_plate") {
    return <span className="rounded bg-amber-950/50 px-1.5 text-amber-200">Nouveau (Sans plaque)</span>;
  }
  return <span className="text-[var(--ledger-muted)]">Nouveau</span>;
}

function KindPicker({
  kind,
  onKind,
}: {
  kind: LedgerNodeKind;
  onKind: (k: LedgerNodeKind) => void;
}) {
  return (
    <select
      className="ledger-btn max-w-[5rem] text-[9px]"
      value={kind}
      onChange={(e) => onKind(e.target.value as LedgerNodeKind)}
    >
      {(Object.keys(ledgerNodeKindLabels) as LedgerNodeKind[]).map((k) => (
        <option key={k} value={k}>
          {ledgerNodeKindLabels[k]}
        </option>
      ))}
    </select>
  );
}