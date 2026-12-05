"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatUsd } from "@/content/honoraires";
import { packageTotalFromParams } from "@/lib/contracts/engagements/engagement-params-base";
import { EngagementAttachOrg } from "@/components/portal/engagements/EngagementAttachOrg";
import { EngagementDeletePanel } from "@/components/portal/engagements/EngagementDeletePanel";

type FieldDef = { type: string; label: string; hint?: string };
type FieldGroup = { label: string; fields: string[] };
type ModuleDef = { label: string; hint: string };
type CatalogTemplate = {
  id: string;
  title: string;
  formHint?: string;
  fieldGroups: FieldGroup[];
};
type LineItem = { id: string; label: string; amountUsd: number };

type OrgLink = { id: string; displayName: string; legalName: string; representativeName: string };

type Props = {
  engagementId: string;
  templateId: string;
  initialParams: Record<string, unknown>;
  templateMeta: CatalogTemplate;
  fieldDefs: Record<string, FieldDef>;
  moduleKeys: string[];
  moduleDefs: Record<string, ModuleDef>;
  organization: OrgLink | null;
  isOrphan: boolean;
  showStaffOrgLink?: boolean;
  canDelete?: boolean;
  deleteConfirmLabel?: string;
  deleteRedirectHref?: string;
};

function FieldHint({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="text-xs leading-relaxed text-[var(--scorp-muted)]">{text}</p>;
}

export function EngagementFormBuilder({
  engagementId,
  templateId,
  initialParams,
  templateMeta,
  fieldDefs,
  moduleKeys,
  moduleDefs,
  organization,
  isOrphan,
  showStaffOrgLink = false,
  canDelete,
  deleteConfirmLabel,
  deleteRedirectHref,
}: Props) {
  const [params, setParams] = useState<Record<string, unknown>>(initialParams);
  const [busy, setBusy] = useState<"save" | "pdf" | "html" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<
    { version: number; generatedAt: string; paramsHash: string }[]
  >([]);

  const loadRevisions = useCallback(async () => {
    const res = await fetch(`/api/portal/engagements/${engagementId}/revisions`);
    if (!res.ok) return;
    const data = (await res.json()) as { revisions: typeof revisions };
    setRevisions(data.revisions ?? []);
  }, [engagementId]);

  useEffect(() => {
    void loadRevisions();
  }, [loadRevisions]);

  const computedTotal = useMemo(() => {
    return packageTotalFromParams({ ...params, templateId } as unknown as Parameters<typeof packageTotalFromParams>[0]);
  }, [params, templateId]);

  const useTotalOverride = params.packageTotalOverride != null;

  async function save() {
    setBusy("save");
    setError(null);
    try {
      const res = await fetch(`/api/portal/engagements/${engagementId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ params }),
      });
      if (!res.ok) {
        setError("Sauvegarde impossible.");
        return;
      }
    } finally {
      setBusy(null);
    }
  }

  async function generate(format: "pdf" | "html") {
    if (isOrphan) {
      setError("Rattachez une entreprise avant de générer un PDF.");
      return;
    }
    setBusy(format === "pdf" ? "pdf" : "html");
    setError(null);
    try {
      const patch = await fetch(`/api/portal/engagements/${engagementId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ params }),
      });
      if (!patch.ok) {
        setError("Sauvegarde impossible.");
        return;
      }
      const res = await fetch(
        `/api/portal/engagements/${engagementId}/pdf?format=${format}&force=1`,
        { method: "POST" },
      );
      if (!res.ok) {
        setError("Génération impossible.");
        return;
      }
      if (format === "html") {
        const html = await res.text();
        const w = window.open("", "_blank");
        if (w) {
          w.document.write(html);
          w.document.close();
        }
      } else {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${templateId}-${String(params.contractDate ?? "draft")}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
      await loadRevisions();
    } finally {
      setBusy(null);
    }
  }

  function setField(key: string, value: unknown) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  function moduleLabel(key: string): string {
    return moduleDefs[key]?.label ?? key;
  }

  function renderField(key: string) {
    const def = fieldDefs[key];
    if (!def) return null;
    const label = def.label;

    if (def.type === "date") {
      return (
        <label key={key} className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          <input
            type="date"
            value={String(params[key] ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    if (def.type === "textarea") {
      return (
        <label key={key} className="flex flex-col gap-1 text-sm sm:col-span-2">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          <FieldHint text={def.hint} />
          <textarea
            rows={3}
            value={String(params[key] ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    if (def.type === "usd" || def.type === "number" || def.type === "percent") {
      return (
        <label key={key} className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          {def.hint ? <FieldHint text={def.hint} /> : null}
          <input
            type="number"
            min={0}
            value={Number(params[key] ?? 0)}
            onChange={(e) => setField(key, Number(e.target.value))}
          />
        </label>
      );
    }
    if (def.type === "usd_optional") {
      if (!useTotalOverride) return null;
      return (
        <label key={key} className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
          <FieldHint text={def.hint} />
          <input
            type="number"
            min={0}
            value={Number(params.packageTotalOverride ?? computedTotal)}
            onChange={(e) => setField("packageTotalOverride", Number(e.target.value))}
          />
        </label>
      );
    }
    if (def.type === "line_items") {
      const items = (params.lineItems as LineItem[]) ?? [];
      return (
        <div key={key} className="space-y-3 sm:col-span-2">
          <div>
            <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
            <FieldHint text={def.hint} />
          </div>
          {items.map((row, i) => (
            <div key={row.id || i} className="grid gap-2 rounded border border-[var(--scorp-border)] p-3 sm:grid-cols-3">
              <input
                value={row.label}
                placeholder="Libellé (ex. Forfait mandat)"
                aria-label="Libellé du poste"
                onChange={(e) => {
                  const next = [...items];
                  next[i] = { ...row, label: e.target.value };
                  setField("lineItems", next);
                }}
              />
              <input
                type="number"
                min={0}
                placeholder="Montant USD"
                aria-label="Montant USD"
                value={row.amountUsd}
                onChange={(e) => {
                  const next = [...items];
                  next[i] = { ...row, amountUsd: Number(e.target.value) };
                  setField("lineItems", next);
                }}
              />
              <button
                type="button"
                className="text-xs text-[var(--scorp-muted)] text-left"
                onClick={() => setField("lineItems", items.filter((_, j) => j !== i))}
              >
                Retirer ce poste
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-xs text-[var(--scorp-gold)] underline"
            onClick={() =>
              setField("lineItems", [
                ...items,
                { id: `line_${items.length + 1}`, label: "", amountUsd: 0 },
              ])
            }
          >
            Ajouter une ligne honoraire
          </button>
        </div>
      );
    }
    if (def.type === "modules") {
      const mods = (params.modules as Record<string, boolean>) ?? {};
      if (moduleKeys.length === 0) return null;
      return (
        <div key={key} className="space-y-3 sm:col-span-2">
          <div>
            <span className="text-xs font-medium text-white">{label}</span>
            <FieldHint text={def.hint} />
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {moduleKeys.map((mk) => (
              <li key={mk}>
                <label className="flex cursor-pointer gap-3 rounded border border-[var(--scorp-border)] p-3 has-[:checked]:border-[var(--scorp-gold)]">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={Boolean(mods[mk])}
                    onChange={(e) => setField("modules", { ...mods, [mk]: e.target.checked })}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm text-white">{moduleLabel(mk)}</span>
                    {moduleDefs[mk]?.hint ? (
                      <span className="mt-1 block text-xs text-[var(--scorp-muted)]">
                        {moduleDefs[mk].hint}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return (
      <label key={key} className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
        {def.hint ? <FieldHint text={def.hint} /> : null}
        <input value={String(params[key] ?? "")} onChange={(e) => setField(key, e.target.value)} />
      </label>
    );
  }

  return (
    <div className="portal-card space-y-6 p-6">
      <div className="space-y-1">
        <p className="text-sm text-white">{templateMeta.title}</p>
        <p className="text-xs text-[var(--scorp-muted)]">
          Chaque PDF généré crée une version archivée (historique en bas de page).
        </p>
        {templateMeta.formHint ? (
          <p className="rounded border border-[var(--scorp-border)] bg-white/5 p-3 text-xs leading-relaxed text-[var(--scorp-muted)]">
            {templateMeta.formHint}
          </p>
        ) : null}
      </div>

      {isOrphan ? (
        <section className="rounded border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
          <p className="text-sm text-amber-100">Ce brouillon n&apos;est rattaché à aucune structure.</p>
          <EngagementAttachOrg engagementId={engagementId} />
        </section>
      ) : organization ? (
        <section className="rounded border border-[var(--scorp-border)] bg-white/5 p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">Entreprise liée</p>
          <p className="mt-1 text-sm text-white">{organization.displayName}</p>
          <p className="text-xs text-[var(--scorp-muted)]">
            {organization.legalName} · signataire {organization.representativeName}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link
              href={`/portal/tools/contracts/org/${encodeURIComponent(organization.id)}?tab=mandats`}
              className="text-[var(--scorp-gold)] underline"
            >
              Dossier · Mandats cabinet
            </Link>
            {showStaffOrgLink ? (
              <Link href={`/portal/entreprise/${organization.id}`} className="text-[var(--scorp-gold)] underline">
                Fiche employeur
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      {templateMeta.fieldGroups.map((group) => (
        <section key={group.label} className="space-y-3">
          <h2 className="text-sm font-medium text-white">{group.label}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {group.fields.includes("packageTotalOverride") ? (
              <>
                <p className="text-sm text-[var(--scorp-gold)] sm:col-span-2">
                  Total calculé : {formatUsd(computedTotal)}
                </p>
                <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={useTotalOverride}
                      onChange={(e) =>
                        setField(
                          "packageTotalOverride",
                          e.target.checked ? computedTotal : null,
                        )
                      }
                    />
                    <span>Forcer le total affiché au contrat</span>
                  </span>
                  <FieldHint text={fieldDefs.packageTotalOverride?.hint} />
                </label>
              </>
            ) : null}
            {group.fields.map((f) => renderField(f))}
          </div>
        </section>
      ))}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="rounded border border-[var(--scorp-border)] px-4 py-2 text-sm text-white"
          disabled={busy !== null}
          onClick={() => void save()}
        >
          {busy === "save" ? "…" : "Sauvegarder le brouillon"}
        </button>
        <button
          type="button"
          className="scorp-btn-primary px-4 py-2 text-sm"
          disabled={busy !== null || isOrphan}
          onClick={() => void generate("pdf")}
        >
          {busy === "pdf" ? "PDF…" : "Télécharger PDF"}
        </button>
        <button
          type="button"
          className="rounded border border-[var(--scorp-border)] px-4 py-2 text-sm text-white"
          disabled={busy !== null || isOrphan}
          onClick={() => void generate("html")}
        >
          {busy === "html" ? "Aperçu…" : "Aperçu HTML"}
        </button>
      </div>

      {revisions.length > 0 ? (
        <section className="space-y-2 border-t border-[var(--scorp-border)] pt-4">
          <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
            Historique PDF
          </h3>
          <ul className="space-y-1 text-xs text-[var(--scorp-muted)]">
            {revisions.map((r) => (
              <li key={r.version} className="flex flex-wrap items-center gap-3">
                <span>Version {r.version}</span>
                <span>{new Date(r.generatedAt).toLocaleString("fr-FR")}</span>
                <a
                  className="text-[var(--scorp-gold)] underline"
                  href={`/api/portal/engagements/${engagementId}/revisions/${r.version}/pdf`}
                >
                  Télécharger
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {canDelete && deleteConfirmLabel && deleteRedirectHref ? (
        <EngagementDeletePanel
          engagementId={engagementId}
          confirmLabel={deleteConfirmLabel}
          redirectHref={deleteRedirectHref}
        />
      ) : null}
    </div>
  );
}