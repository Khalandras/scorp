import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { contractsContentRoot } from "@/lib/contracts/paths";
import type { ContractPayload } from "@/lib/contracts/types";

const fieldDefSchema = z.object({
  type: z.enum(["text", "textarea", "number", "boolean"]),
  label: z.string(),
  hint: z.string().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

const clauseEntrySchema = z.object({
  fields: z.array(z.string()),
  defaults: z.record(z.string(), z.unknown()),
  requiredFields: z.array(z.string()).default([]),
});

const catalogSchema = z.object({
  version: z.number(),
  fieldDefs: z.record(z.string(), fieldDefSchema),
  clauses: z.record(z.string(), clauseEntrySchema),
});

export type ClauseFieldDef = z.infer<typeof fieldDefSchema> & { key: string };
export type ClauseCatalog = z.infer<typeof catalogSchema>;

let cachedCatalog: ClauseCatalog | null = null;

export function loadClauseCatalog(): ClauseCatalog {
  if (cachedCatalog) return cachedCatalog;
  const file = path.join(contractsContentRoot(), "clause-catalog.json");
  const raw = fs.readFileSync(file, "utf8");
  cachedCatalog = catalogSchema.parse(JSON.parse(raw));
  return cachedCatalog;
}

export function getClauseCatalogEntry(clauseId: string) {
  return loadClauseCatalog().clauses[clauseId];
}

export function getClauseFieldDefs(clauseId: string): ClauseFieldDef[] {
  const entry = getClauseCatalogEntry(clauseId);
  if (!entry) return [];
  const defs = loadClauseCatalog().fieldDefs;
  return entry.fields
    .map((key) => {
      const d = defs[key];
      if (!d) return null;
      return { key, ...d };
    })
    .filter((x): x is ClauseFieldDef => x !== null);
}

export function defaultClauseParams(clauseId: string): Record<string, unknown> {
  const entry = getClauseCatalogEntry(clauseId);
  if (!entry) return {};
  return { ...entry.defaults };
}

/** Clauses effectivement incluses au contrat (cases cochées). */
export function activeClauseIds(payload: ContractPayload): string[] {
  return [...new Set(payload.clauses ?? [])];
}

export function normalizeClauseParams(payload: ContractPayload): ContractPayload {
  const active = new Set(activeClauseIds(payload));
  const catalog = loadClauseCatalog();
  const next: Record<string, Record<string, unknown>> = {};
  for (const id of active) {
    const entry = catalog.clauses[id];
    if (!entry) continue;
    const merged = { ...entry.defaults, ...(payload.clauseParams?.[id] ?? {}) };
    next[id] = merged;
  }
  return { ...payload, clauseParams: Object.keys(next).length ? next : undefined };
}

function enrichClauseDisplay(clauseId: string, params: Record<string, unknown>): Record<string, unknown> {
  const out = { ...params };
  if (clauseId === "vehicle") {
    const fuel = Boolean(params.fuelCardIncluded);
    out.fuelCardLine = fuel
      ? "Une carte carburant professionnelle est remise au salarié."
      : "Aucune carte carburant n'est fournie, sauf décision ultérieure de l'employeur.";
  }
  if (clauseId === "intellectual_property") {
    const note = String(params.exceptionsNote ?? "").trim();
    out.exceptionsBlock = note
      ? `Exception convenue : ${note}`
      : "";
  }
  if (clauseId === "non_solicitation_clients") {
    const scope = String(params.scopeNote ?? "").trim();
    out.scopeSuffix = scope ? ` (${scope})` : "";
    if (out.postContractWeeks == null && params.postContractMonths != null) {
      out.postContractWeeks = Math.max(1, Math.round(Number(params.postContractMonths) * 4.33));
    }
    if (out.lookbackWeeks == null && params.lookbackMonths != null) {
      out.lookbackWeeks = Math.max(1, Math.round(Number(params.lookbackMonths) * 4.33));
    }
  }
  if (clauseId === "participation_standard" || clauseId === "participation_restaurant") {
    const pct = Number(params.personalSalesCommissionPercent);
    if (Number.isFinite(pct) && pct > 0) {
      const basis = String(params.personalSalesCommissionBasis ?? "").trim() || "le chiffre d'affaires des ventes réalisées personnellement par le salarié";
      out.commissionVentPersoBlock = `**Commission ventes personnelles.** Le salarié perçoit en outre une commission de **${pct} %** calculée sur ${basis}, dans la limite des plafonds légaux (notamment 90 % du chiffre d'affaires qu'il rapporte).`;
    } else {
      out.commissionVentPersoBlock = "";
    }
    const weeklyCap = Number(params.weeklyBonusCapAmount);
    const monthlyCap = Number(params.monthlyBonusCapAmount);
    if (Number.isFinite(weeklyCap) && weeklyCap > 0) {
      out.monthlyBonusCapBlock = `**Plafond hebdomadaire.** Le total des primes et commissions versées au salarié sur une semaine de paie ne peut excéder **${weeklyCap.toLocaleString("fr-FR")} $**, sans préjudice des plafonds légaux.`;
    } else if (Number.isFinite(monthlyCap) && monthlyCap > 0) {
      out.monthlyBonusCapBlock = `**Plafond mensuel.** Le total des primes et commissions versées au salarié sur un mois civil ne peut excéder **${monthlyCap.toLocaleString("fr-FR")} $**, sans préjudice des plafonds légaux.`;
    } else {
      out.monthlyBonusCapBlock = "";
    }
  }
  return out;
}

export function resolveClauseParams(payload: ContractPayload): Record<string, Record<string, unknown>> {
  const normalized = normalizeClauseParams(payload);
  const result: Record<string, Record<string, unknown>> = {};
  for (const id of activeClauseIds(normalized)) {
    const base = normalized.clauseParams?.[id] ?? defaultClauseParams(id);
    result[id] = enrichClauseDisplay(id, base);
  }
  return result;
}

export type ClauseValidationError = { clauseId: string; field: string; message: string };

export function validateClauseParams(payload: ContractPayload): ClauseValidationError[] {
  const errors: ClauseValidationError[] = [];
  const catalog = loadClauseCatalog();
  const normalized = normalizeClauseParams(payload);

  for (const id of activeClauseIds(normalized)) {
    const entry = catalog.clauses[id];
    if (!entry) continue;
    const values = normalized.clauseParams?.[id] ?? {};
    const optionalKeys = entry.fields.filter((k) => !entry.requiredFields.includes(k));
    for (const fieldKey of [...entry.requiredFields, ...optionalKeys]) {
      const def = catalog.fieldDefs[fieldKey];
      const val = values[fieldKey];
      const required = entry.requiredFields.includes(fieldKey);
      if (def?.type === "number") {
        if (val === undefined || val === null || val === "") {
          if (required) {
            errors.push({ clauseId: id, field: fieldKey, message: `${def.label} requis` });
          }
          continue;
        }
        const n = Number(val);
        if (!Number.isFinite(n)) {
          errors.push({ clauseId: id, field: fieldKey, message: `${def.label} invalide` });
          continue;
        }
        if (def.min !== undefined && n < def.min) {
          errors.push({ clauseId: id, field: fieldKey, message: `${def.label} trop bas` });
        }
        if (def.max !== undefined && n > def.max) {
          errors.push({ clauseId: id, field: fieldKey, message: `${def.label} trop élevé` });
        }
      } else if (def?.type === "boolean") {
        /* bool always ok */
      } else {
        const s = String(val ?? "").trim();
        if (!s && required) {
          errors.push({ clauseId: id, field: fieldKey, message: `${def?.label ?? fieldKey} requis` });
        }
      }
    }
  }
  return errors;
}

export function clauseCatalogForApi() {
  const catalog = loadClauseCatalog();
  return {
    fieldDefs: catalog.fieldDefs,
    clauses: catalog.clauses,
  };
}