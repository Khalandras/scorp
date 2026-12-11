"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LedgerKindGlyph } from "@/components/ledger/icons/LedgerKindGlyph";
import { ledgerEdgeCategoryLabels } from "@/lib/ledger/ledger-graph-labels";
import { ledgerNodeKindLabels } from "@/lib/ledger/ledger-graph-labels";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";

type EntityDraft = {
  ref: "existing" | "new";
  kind: LedgerNodeKind;
  id?: string;
  draftLabel: string;
};

type ClauseDraft = {
  subject: EntityDraft;
  object: EntityDraft;
  category: string;
  label: string;
  certainty: string;
};

type ParsePayload = {
  clauses: ClauseDraft[];
  entities: EntityDraft[];
  warnings: string[];
};

export function LedgerOrganicIngestConsole({
  onClose,
  onInjected,
}: {
  onClose: () => void;
  onInjected: (result: { focusNodeKey?: string; createdNodeKeys?: string[] }) => void;
}) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ParsePayload | null>(null);
  const [clauses, setClauses] = useState<ClauseDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const parseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runParse = useCallback(async (t: string) => {
    if (!t.trim()) {
      setPreview(null);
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
    setClauses(data.clauses ?? []);
  }, []);

  useEffect(() => {
    if (parseTimer.current) clearTimeout(parseTimer.current);
    parseTimer.current = setTimeout(() => void runParse(text), 280);
    return () => {
      if (parseTimer.current) clearTimeout(parseTimer.current);
    };
  }, [text, runParse]);

  function updateClause(i: number, patch: Partial<ClauseDraft>) {
    setClauses((prev) => {
      const next = [...prev];
      next[i] = { ...next[i]!, ...patch };
      return next;
    });
  }

  function updateEntityInClause(
    ci: number,
    side: "subject" | "object",
    patch: Partial<EntityDraft>,
  ) {
    setClauses((prev) => {
      const next = [...prev];
      const row = next[ci]!;
      next[ci] = { ...row, [side]: { ...row[side], ...patch } };
      return next;
    });
  }

  async function inject() {
    if (!clauses.length) return;
    setBusy(true);
    const body = {
      clauses: clauses.map((c) => ({
        subject: { ...c.subject },
        object: { ...c.object },
        category: c.category as LedgerEdgeCategory,
        label: c.label,
        certainty: c.certainty as "CONFIRMED" | "RUMOR",
      })),
    };
    const res = await fetch("/api/ledger/quick-parse-commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) return;
    const data = (await res.json()) as { focusNodeKey?: string; createdNodeKeys?: string[] };
    setText("");
    setPreview(null);
    setClauses([]);
    onInjected(data);
  }

  return (
    <div className="shrink-0 border-b border-[var(--ledger-border)] bg-[color-mix(in_srgb,var(--ledger-surface)_96%,black)] px-3 py-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="font-portal-mono text-xs uppercase tracking-wider text-[var(--ledger-accent)]">
          Ingestion organique
        </p>
        <button type="button" className="ledger-btn px-2 py-0.5 text-[10px]" onClick={onClose}>
          Replier
        </button>
      </div>
      <textarea
        className="w-full rounded border border-[var(--ledger-border)] bg-black/30 px-2 py-2 font-mono text-xs text-[var(--ledger-text)]"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ex. K. Vance utilise la 44 LS 9821, aperçu aux Quais sud avec L. Mercer du groupe Veille sud"
      />
      {preview?.warnings?.length ? (
        <ul className="mt-1 text-[10px] text-amber-200/90">
          {preview.warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      ) : null}
      {preview?.entities?.length ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {preview.entities.map((e, i) => (
            <li
              key={i}
              className="flex items-center gap-1 rounded border border-[var(--ledger-border)] px-2 py-1 text-[10px]"
            >
              <LedgerKindGlyph kind={e.kind} size={12} style={{ color: `var(--ledger-node-${e.kind})` }} />
              <span>{e.draftLabel}</span>
              <span className="text-[var(--ledger-muted)]">
                {e.ref === "existing" ? "· connu" : "· nouveau"}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {clauses.length > 0 ? (
        <ul className="mt-2 max-h-36 space-y-2 overflow-y-auto">
          {clauses.map((c, ci) => (
            <li key={ci} className="rounded border border-[var(--ledger-border)] p-2 text-[10px]">
              <div className="flex flex-wrap items-center gap-2">
                <EntityChip
                  entity={c.subject}
                  onKind={(kind) => updateEntityInClause(ci, "subject", { kind })}
                  onLabel={(draftLabel) => updateEntityInClause(ci, "subject", { draftLabel })}
                />
                <span className="text-[var(--ledger-muted)]">
                  {ledgerEdgeCategoryLabels[c.category as LedgerEdgeCategory] ?? c.label}
                </span>
                <EntityChip
                  entity={c.object}
                  onKind={(kind) => updateEntityInClause(ci, "object", { kind })}
                  onLabel={(draftLabel) => updateEntityInClause(ci, "object", { draftLabel })}
                />
                <select
                  className="ledger-btn text-[10px]"
                  value={c.certainty}
                  onChange={(e) => updateClause(ci, { certainty: e.target.value })}
                >
                  <option value="CONFIRMED">Confirmé</option>
                  <option value="RUMOR">Rumeur</option>
                </select>
                <button
                  type="button"
                  className="text-red-400 underline"
                  onClick={() => setClauses((p) => p.filter((_, j) => j !== ci))}
                >
                  Retirer
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        disabled={busy || clauses.length === 0}
        className="ledger-btn mt-3 text-xs"
        onClick={() => void inject()}
      >
        Injecter dans le Cortex
      </button>
    </div>
  );
}

function EntityChip({
  entity,
  onKind,
  onLabel,
}: {
  entity: EntityDraft;
  onKind: (k: LedgerNodeKind) => void;
  onLabel: (s: string) => void;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <LedgerKindGlyph kind={entity.kind} size={12} style={{ color: `var(--ledger-node-${entity.kind})` }} />
      <input
        className="w-24 bg-transparent"
        value={entity.draftLabel}
        onChange={(e) => onLabel(e.target.value)}
      />
      <select
        className="ledger-btn max-w-[5rem] text-[9px]"
        value={entity.kind}
        onChange={(e) => onKind(e.target.value as LedgerNodeKind)}
      >
        {(Object.keys(ledgerNodeKindLabels) as LedgerNodeKind[]).map((k) => (
          <option key={k} value={k}>
            {ledgerNodeKindLabels[k]}
          </option>
        ))}
      </select>
    </span>
  );
}