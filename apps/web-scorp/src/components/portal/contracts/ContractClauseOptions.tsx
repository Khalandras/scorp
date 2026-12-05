"use client";

import type { ContractPayload } from "@/lib/contracts/types";
import { evaluateWhen } from "@/lib/contracts/interpolate";

type ClauseFieldDef = {
  key: string;
  type: "text" | "textarea" | "number" | "boolean";
  label: string;
  hint?: string;
  min?: number;
  max?: number;
};

type ClauseRow = { id: string; label: string; required?: boolean; when?: string };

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

function isClauseActive(payload: ContractPayload, clauseId: string): boolean {
  return (payload.clauses ?? []).includes(clauseId);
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
          checked={Boolean(value)}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        {def.label}
      </label>
    );
  }
  if (def.type === "textarea") {
    return (
      <label className="block text-xs text-[var(--scorp-muted)]">
        {def.label}
        <textarea
          className="portal-field mt-1 min-h-[72px]"
          value={String(value ?? "")}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
        {def.hint ? <span className="text-[10px] opacity-80">{def.hint}</span> : null}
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
          value={value === undefined || value === null ? "" : Number(value)}
          min={def.min}
          max={def.max}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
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

export function ContractClauseOptions({
  clauses,
  catalog,
  payload,
  setPayload,
  readOnly,
}: {
  clauses: ClauseRow[];
  catalog: CatalogSlice;
  payload: ContractPayload;
  setPayload: (p: ContractPayload | ((prev: ContractPayload) => ContractPayload)) => void;
  readOnly?: boolean;
}) {
  const vars = payload as unknown as Record<string, unknown>;

  const visible = clauses.filter(
    (c) => !c.when || evaluateWhen(c.when, vars),
  );

  function toggleClause(clauseId: string, checked: boolean) {
    if (clauseId.startsWith("participation_")) return;
    setPayload((p) => {
      const set = new Set(p.clauses ?? []);
      const clauseParams = { ...p.clauseParams };
      if (checked) {
        set.add(clauseId);
        if (!clauseParams[clauseId]) {
          clauseParams[clauseId] = { ...defaultsForClause(catalog, clauseId) };
        }
      } else {
        set.delete(clauseId);
        delete clauseParams[clauseId];
      }
      const next: ContractPayload = {
        ...p,
        clauses: [...set],
        clauseParams: Object.keys(clauseParams).length ? clauseParams : undefined,
      };
      if (clauseId === "vehicle") {
        next.contract = { ...next.contract, vehicleEnabled: checked };
      }
      return next;
    });
  }

  return (
    <section className="portal-card p-6 space-y-4">
      <h2 className="text-sm font-medium text-white">Options</h2>
      {visible.map((c) => {
        const active = isClauseActive(payload, c.id);
        const fields = fieldDefsForClause(catalog, c.id);
        const params = payload.clauseParams?.[c.id] ?? defaultsForClause(catalog, c.id);
        return (
          <div key={c.id} className="space-y-2 border-b border-white/5 pb-4 last:border-0">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={active}
                onChange={(e) => toggleClause(c.id, e.target.checked)}
              />
              {c.label}
            </label>
            {active && fields.length > 0 ? (
              <div className="ml-6 grid gap-3 sm:grid-cols-2">
                {fields.map((def) => (
                  <ClauseFieldInput
                    key={def.key}
                    def={def}
                    value={params[def.key]}
                    disabled={readOnly}
                    onChange={(v) => setPayload((p) => setClauseParam(p, catalog, c.id, def.key, v))}
                  />
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}