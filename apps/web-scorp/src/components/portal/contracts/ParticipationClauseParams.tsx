"use client";

import type { ContractPayload } from "@/lib/contracts/types";

type ClauseFieldDef = {
  key: string;
  type: "text" | "textarea" | "number" | "boolean";
  label: string;
  hint?: string;
  min?: number;
  max?: number;
};

type CatalogSlice = {
  fieldDefs: Record<string, { type: string; label: string; hint?: string; min?: number; max?: number }>;
  clauses: Record<string, { fields: string[]; defaults: Record<string, unknown>; requiredFields: string[] }>;
};

function fieldDefsForClause(catalog: CatalogSlice, clauseId: string): ClauseFieldDef[] {
  const entry = catalog.clauses[clauseId];
  if (!entry) return [];
  const out: ClauseFieldDef[] = [];
  for (const key of entry.fields) {
    const d = catalog.fieldDefs[key];
    if (!d) continue;
    out.push({
      key,
      type: d.type as ClauseFieldDef["type"],
      label: d.label,
      hint: d.hint,
      min: d.min,
      max: d.max,
    });
  }
  return out;
}

function defaultsForClause(catalog: CatalogSlice, clauseId: string): Record<string, unknown> {
  return { ...(catalog.clauses[clauseId]?.defaults ?? {}) };
}

function setClauseParam(
  payload: ContractPayload,
  catalog: CatalogSlice,
  clauseId: string,
  fieldKey: string,
  value: unknown,
): ContractPayload {
  const current = payload.clauseParams?.[clauseId] ?? defaultsForClause(catalog, clauseId);
  return {
    ...payload,
    clauseParams: {
      ...payload.clauseParams,
      [clauseId]: { ...current, [fieldKey]: value },
    },
  };
}

function ClauseFieldInput({
  def,
  value,
  disabled,
  onChange,
}: {
  def: ClauseFieldDef;
  value: unknown;
  disabled?: boolean;
  onChange: (v: unknown) => void;
}) {
  if (def.type === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          disabled={disabled}
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        {def.label}
      </label>
    );
  }
  if (def.type === "number") {
    return (
      <label className="block text-xs text-[var(--scorp-muted)]">
        {def.label}
        <input
          type="number"
          className="portal-field mt-1"
          disabled={disabled}
          min={def.min}
          max={def.max}
          value={value === undefined || value === "" ? "" : Number(value)}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
        {def.hint ? <span className="text-[10px] opacity-80">{def.hint}</span> : null}
      </label>
    );
  }
  if (def.type === "textarea") {
    return (
      <label className="block text-xs text-[var(--scorp-muted)] sm:col-span-2">
        {def.label}
        <textarea
          className="portal-field mt-1 min-h-[72px]"
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
        {def.hint ? <span className="text-[10px] opacity-80">{def.hint}</span> : null}
      </label>
    );
  }
  return (
    <label className="block text-xs text-[var(--scorp-muted)]">
      {def.label}
      <input
        className="portal-field mt-1"
        value={String(value ?? "")}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {def.hint ? <span className="text-[10px] opacity-80">{def.hint}</span> : null}
    </label>
  );
}

export function ParticipationClauseParams({
  clauseId,
  catalog,
  payload,
  setPayload,
  readOnly,
}: {
  clauseId: string;
  catalog: CatalogSlice;
  payload: ContractPayload;
  setPayload: (p: ContractPayload | ((prev: ContractPayload) => ContractPayload)) => void;
  readOnly?: boolean;
}) {
  const fields = fieldDefsForClause(catalog, clauseId);
  const params = payload.clauseParams?.[clauseId] ?? defaultsForClause(catalog, clauseId);

  if (!fields.length) return null;

  return (
    <div className="mt-4 space-y-3 rounded border border-white/10 bg-white/[0.02] p-4">
      <p className="text-xs text-[var(--scorp-muted)]">
        Clause de participation incluse avec ce modèle de rémunération. Pour la retirer, passez sur forfait fixe.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((def) => (
          <ClauseFieldInput
            key={def.key}
            def={def}
            value={params[def.key]}
            disabled={readOnly}
            onChange={(v) => setPayload((p) => setClauseParam(p, catalog, clauseId, def.key, v))}
          />
        ))}
      </div>
    </div>
  );
}