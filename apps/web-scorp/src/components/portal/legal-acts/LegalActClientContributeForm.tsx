"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { cssFontFamily } from "@/lib/contracts/css-font-family";
import { renderTypographicSignature } from "@/lib/contracts/signature-script-html";
import { legalActOptionLabel } from "@/lib/legal-acts/legal-act-field-labels";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import {
  LegalActChronoEditor,
  LegalActDeclarationEditor,
  LegalActPlainteEditor,
} from "@/components/portal/legal-acts/LegalActTemplateFieldEditors";

type FieldDef = {
  type: string;
  label: string;
  options?: string[];
};

export function LegalActClientContributeForm({
  token,
  templateKey,
  documentTitle,
  guidance,
  editors,
  editableKeys,
  readonlyFields,
  fieldDefs,
  initialParams,
  signatureFonts,
  showClientSignature,
}: {
  token: string;
  templateKey: string;
  documentTitle: string;
  guidance: string;
  editors: string[];
  editableKeys: string[];
  readonlyFields: { key: string; label: string; value: string }[];
  fieldDefs: Record<string, FieldDef>;
  initialParams: ProcedureActParams;
  signatureFonts: { family: string }[];
  showClientSignature: boolean;
}) {
  const [params, setParams] = useState<ProcedureActParams>(initialParams);
  const [busy, setBusy] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const editableSet = useMemo(() => new Set(editableKeys), [editableKeys]);

  function setField(key: string, value: unknown) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  function renderClientField(key: string) {
    if (!editableSet.has(key)) return null;
    const def = fieldDefs[key];
    if (!def) return null;
    const val = params[key];
    if (def.type === "textarea") {
      return (
        <label key={key} className="block text-sm">
          <span className="text-neutral-600">{def.label}</span>
          <textarea
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            rows={4}
            value={String(val ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    if (def.type === "select") {
      return (
        <label key={key} className="block text-sm">
          <span className="text-neutral-600">{def.label}</span>
          <select
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            value={String(val ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          >
            <option value="">—</option>
            {(def.options ?? []).map((o) => (
              <option key={o} value={o}>
                {legalActOptionLabel(key, o)}
              </option>
            ))}
          </select>
        </label>
      );
    }
    if (def.type === "date") {
      return (
        <label key={key} className="block text-sm">
          <span className="text-neutral-600">{def.label}</span>
          <input
            type="date"
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            value={String(val ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    return (
      <label key={key} className="block text-sm">
        <span className="text-neutral-600">{def.label}</span>
        <input
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          value={String(val ?? "")}
          onChange={(e) => setField(key, e.target.value)}
        />
      </label>
    );
  }

  const clientFields = editableKeys.filter((k) => fieldDefs[k] && !["sequences", "witnesses"].includes(k));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const patch: Record<string, unknown> = {};
    for (const key of editableKeys) {
      if (params[key] !== undefined) patch[key] = params[key];
    }
    const res = await fetch(`/api/public/legal-acts/contribute/${token}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Enregistrement refusé. Vérifiez le lien ou contactez le cabinet.");
      return;
    }
    const data = (await res.json()) as { savedAt?: string };
    setSavedAt(data.savedAt ?? new Date().toISOString());
  }

  const clientSigPreviewName =
    String(params.clientSignatoryName ?? "").trim() ||
    String(params.clientDisplayName ?? "").trim() ||
    "";
  const clientSigFont = cssFontFamily(String(params.clientSignatureFont ?? "Caveat"));

  return (
    <form onSubmit={submit} className="space-y-6 rounded border border-neutral-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-neutral-600">{guidance}</p>
      <p className="text-xs text-neutral-500">
        Document confidentiel. Ne partagez pas ce lien. Les textes juridiques seront validés par votre avocat.
      </p>
      {readonlyFields.map((f) => (
        <div key={f.key} className="text-sm">
          <span className="text-neutral-500">{f.label}</span>
          <p className="font-medium text-neutral-900">{f.value || "—"}</p>
        </div>
      ))}
      <div className="space-y-3">{clientFields.map((k) => renderClientField(k))}</div>
      {editors.includes("chrono") ? (
        <ClientEditorShell params={params} setParams={setParams}>
          <LegalActChronoEditor params={params} setParams={setParams} />
        </ClientEditorShell>
      ) : null}
      {editors.includes("declaration") ? (
        <ClientEditorShell params={params} setParams={setParams}>
          <LegalActDeclarationEditor params={params} setParams={setParams} />
        </ClientEditorShell>
      ) : null}
      {editors.includes("plainte") ? (
        <ClientEditorShell params={params} setParams={setParams}>
          <LegalActPlainteEditor params={params} setParams={setParams} />
        </ClientEditorShell>
      ) : null}
      {showClientSignature && editors.includes("clientSignature") ? (
        <div className="space-y-2 rounded border border-neutral-200 p-4">
          <p className="text-sm font-medium text-neutral-800">Signature</p>
          <label className="block text-sm">
            <span className="text-neutral-600">Nom signataire</span>
            <input
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
              value={String(params.clientSignatoryName ?? "")}
              onChange={(e) => setField("clientSignatoryName", e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-neutral-600">Style de signature</span>
            <select
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
              value={String(params.clientSignatureFont ?? "Caveat")}
              onChange={(e) => setField("clientSignatureFont", e.target.value)}
            >
              {signatureFonts.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.family}
                </option>
              ))}
            </select>
          </label>
          {clientSigPreviewName ? (
            <div className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">Rendu de la griffe</p>
              <div
                className="mt-1 text-2xl text-neutral-900"
                dangerouslySetInnerHTML={{
                  __html: renderTypographicSignature(clientSigPreviewName, clientSigFont, { role: "employee" }),
                }}
              />
            </div>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {savedAt ? (
        <p className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Enregistré le {new Date(savedAt).toLocaleString("fr-FR")}. Vous pouvez revenir plus tard pour modifier.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? "Enregistrement…" : "Enregistrer"}
      </button>
      <p className="text-[10px] text-neutral-400">{documentTitle}</p>
    </form>
  );
}

function ClientEditorShell({
  children,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
  children: React.ReactNode;
}) {
  return <div className="legal-act-client-contribute-editors text-neutral-900 [&_legend]:text-neutral-800">{children}</div>;
}
