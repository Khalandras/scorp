"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import { LegalActFormSection } from "@/components/portal/legal-acts/LegalActFormSection";
import { LegalActPreviewPane } from "@/components/portal/legal-acts/LegalActPreviewPane";
import {
  LegalActChronoEditor,
  LegalActDeclarationEditor,
  LegalActPlainteEditor,
} from "@/components/portal/legal-acts/LegalActTemplateFieldEditors";
import { PortalSplitPreviewShell, useSplitPreviewPane } from "@/components/portal/PortalSplitPreviewTabs";
import {
  CLIENT_ACT_SUBMIT_ISSUE_LABELS,
  clientActSubmitIssue,
  type ClientActSubmitIssue,
} from "@/lib/legal-acts/client-act-submit";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import { legalActOptionLabel } from "@/lib/legal-acts/legal-act-field-labels";
import type { LegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { renderProcedureActHtmlFromBlocks, type LegalActRenderBlocks } from "@/lib/legal-acts/legal-act-render-core";

type FieldDef = { type: string; label: string; options?: string[] };

const EDITOR_KEYS = new Set([
  "sequences",
  "witnesses",
  "attachmentKinds",
  "attachmentFree",
  "denials",
  "denyAllFacts",
  "recognizedFacts",
  "abuseFlags",
  "numberedRequests",
  "grievances",
  "clientSignatoryName",
  "clientSignatureFont",
]);

export function ClientActForm({
  actId,
  template,
  guidance,
  editors,
  editableKeys,
  fieldDefs,
  initialParams,
  organizationNames,
  signatureFonts,
  renderBlocks,
  legalBasisHtml,
  fontFaceCss,
  returnNote,
}: {
  actId: string;
  template: Pick<LegalActTemplate, "id" | "documentTitle">;
  guidance: string;
  editors: string[];
  editableKeys: string[];
  fieldDefs: Record<string, FieldDef>;
  initialParams: ProcedureActParams;
  organizationNames: string[];
  signatureFonts: { family: string }[];
  renderBlocks: LegalActRenderBlocks;
  legalBasisHtml: string;
  fontFaceCss: string;
  returnNote: string;
}) {
  const toast = useScorpToast();
  const router = useRouter();
  const [splitPane, setSplitPane] = useSplitPreviewPane();
  const [params, setParams] = useState<ProcedureActParams>(initialParams);
  const [busy, setBusy] = useState(false);

  const previewHtml = useMemo(
    () =>
      renderProcedureActHtmlFromBlocks({
        template: template as LegalActTemplate,
        templateKey: template.id,
        params: { ...params, senderMode: "represente", modules: { client_signature: true } },
        blocks: renderBlocks,
        fontFaceCss,
        legalBasisOverride: legalBasisHtml,
        isDraftPreview: true,
      }),
    [params, template, renderBlocks, fontFaceCss, legalBasisHtml],
  );

  function setField(key: string, value: unknown) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  function editablePatch() {
    return Object.fromEntries(
      editableKeys
        .filter((k) => params[k] !== undefined && !(fieldDefs[k]?.type === "select" && params[k] === ""))
        .map((k) => [k, params[k]]),
    );
  }

  async function send(submit: boolean) {
    if (submit) {
      const issue = clientActSubmitIssue(template.id, params);
      if (issue) {
        toast.error(CLIENT_ACT_SUBMIT_ISSUE_LABELS[issue]);
        return;
      }
      if (!window.confirm("Envoyer l'acte au cabinet ? Vous ne pourrez plus le modifier pendant la relecture.")) return;
    }
    setBusy(true);
    const res = await fetch(`/api/portal/client-acts/${actId}${submit ? "/submit" : ""}`, {
      method: submit ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editablePatch()),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { issue?: ClientActSubmitIssue } | null;
      toast.error(data?.issue ? CLIENT_ACT_SUBMIT_ISSUE_LABELS[data.issue] : "Enregistrement impossible.");
      return;
    }
    toast.success(submit ? "Acte envoyé au cabinet." : "Brouillon enregistré.");
    if (submit) router.refresh();
  }

  async function remove() {
    if (!window.confirm("Supprimer ce brouillon ?")) return;
    setBusy(true);
    const res = await fetch(`/api/portal/client-acts/${actId}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Suppression impossible.");
      return;
    }
    router.push("/portal/actes");
  }

  function renderField(key: string) {
    const def = fieldDefs[key];
    if (!def) return null;
    const value = String(params[key] ?? "");
    const label = key === "clientDisplayName" ? "Votre nom, ou votre entreprise" : def.label;
    return (
      <label key={key} className="block text-sm">
        <span className="text-[var(--scorp-muted)]">{label}</span>
        {def.type === "textarea" ? (
          <textarea
            className="mt-1 w-full text-sm"
            rows={5}
            value={value}
            onChange={(e) => setField(key, e.target.value)}
          />
        ) : def.type === "select" ? (
          <select className="mt-1 w-full text-sm" value={value} onChange={(e) => setField(key, e.target.value)}>
            {(def.options ?? []).map((o) => (
              <option key={o} value={o}>
                {legalActOptionLabel(key, o)}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={def.type === "date" ? "date" : "text"}
            className="mt-1 w-full text-sm"
            list={key === "clientDisplayName" && organizationNames.length ? "client-act-orgs" : undefined}
            value={value}
            onChange={(e) => setField(key, e.target.value)}
          />
        )}
      </label>
    );
  }

  return (
    <div className="portal-card relative p-4">
      <PortalSplitPreviewShell
        pane={splitPane}
        onPaneChange={setSplitPane}
        gridClassName="lg:grid lg:grid-cols-[1fr_460px] lg:gap-6 lg:items-start"
        form={
          <div className="space-y-4">
            {returnNote ? (
              <div className="rounded border border-[var(--scorp-gold)] p-3 text-sm">
                <p className="text-[var(--scorp-gold)]">Le cabinet vous demande de reprendre cet acte</p>
                <p className="mt-1 whitespace-pre-wrap text-white">{returnNote}</p>
              </div>
            ) : null}
            <p className="text-sm text-[var(--scorp-muted)]">{guidance}</p>
            <datalist id="client-act-orgs">
              {organizationNames.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <LegalActFormSection title="Votre acte">
              {editableKeys.filter((k) => !EDITOR_KEYS.has(k)).map(renderField)}
            </LegalActFormSection>
            {editors.includes("chrono") ? <LegalActChronoEditor params={params} setParams={setParams} /> : null}
            {editors.includes("declaration") ? (
              <LegalActDeclarationEditor params={params} setParams={setParams} />
            ) : null}
            {editors.includes("plainte") ? <LegalActPlainteEditor params={params} setParams={setParams} /> : null}
            <LegalActFormSection title="Votre signature">
              <label className="block text-sm">
                <span className="text-[var(--scorp-muted)]">Nom du signataire</span>
                <input
                  className="mt-1 w-full text-sm"
                  value={String(params.clientSignatoryName ?? "")}
                  onChange={(e) => setField("clientSignatoryName", e.target.value)}
                />
              </label>
              <label className="block text-sm">
                <span className="text-[var(--scorp-muted)]">Style de signature</span>
                <select
                  className="mt-1 w-full text-sm"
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
            </LegalActFormSection>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="scorp-btn-primary text-sm" disabled={busy} onClick={() => void send(true)}>
                Envoyer au cabinet
              </button>
              <button
                type="button"
                className="scorp-btn-secondary text-sm"
                disabled={busy}
                onClick={() => void send(false)}
              >
                Enregistrer le brouillon
              </button>
              <button
                type="button"
                className="text-xs text-red-400 underline"
                disabled={busy}
                onClick={() => void remove()}
              >
                Supprimer le brouillon
              </button>
            </div>
          </div>
        }
        preview={
          <div className="portal-doc-preview-pane mt-6 border-[var(--scorp-border)] bg-[var(--scorp-panel)]/40 lg:mt-0">
            <div className="portal-doc-preview-pane__body">
              <div className="portal-doc-preview-stage">
                <LegalActPreviewPane html={previewHtml} />
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}
