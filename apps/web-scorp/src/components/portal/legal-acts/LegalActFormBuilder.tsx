"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { facadePortalLegalActs } from "@/content/facade";
import { PortalExportOverlay } from "@/components/motion/PortalExportOverlay";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import { EngagementMatterPicker } from "@/components/portal/engagements/EngagementMatterPicker";
import { LegalActFormSection } from "@/components/portal/legal-acts/LegalActFormSection";
import { LegalActPreviewPane } from "@/components/portal/legal-acts/LegalActPreviewPane";
import { cssFontFamily } from "@/lib/contracts/css-font-family";
import { renderTypographicSignature } from "@/lib/contracts/signature-script-html";
import { LEGAL_ACT_CHECKLISTS } from "@/lib/legal-acts/legal-act-checklists";
import { legalActOptionLabel } from "@/lib/legal-acts/legal-act-field-labels";
import {
  hasFreeSender,
  LEGAL_ACT_PUBLISH_ISSUE_LABELS,
  legalActPublishIssue,
  resolveSenderMode,
} from "@/lib/legal-acts/legal-act-sender";
import { PORTAL_ALERTS_REFRESH_EVENT } from "@/lib/portal/portal-nav-badges";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import {
  resolveWatermarkOpacity,
  WATERMARK_OPACITY,
  WATERMARK_PRESET_LABELS,
} from "@/lib/legal-acts/legal-act-watermark";
import {
  renderProcedureActHtmlFromBlocks,
  type LegalActRenderBlocks,
} from "@/lib/legal-acts/legal-act-render-core";
import type { LegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { normalizeLegalActPageUrl } from "@/lib/legal-acts/legal-act-page-url";
import { DeliverableJpegPanel } from "@/components/portal/DeliverableJpegPanel";
import {
  PortalSplitPreviewShell,
  useSplitPreviewPane,
} from "@/components/portal/PortalSplitPreviewTabs";
import { ClientActReviewPanel } from "@/components/portal/client-acts/ClientActReviewPanel";
import { LegalActStaffClientContributePanel } from "@/components/portal/legal-acts/LegalActStaffClientContributePanel";
import {
  LegalActSeizedAssetsEditor,
  LegalActChargesEditor,
  LegalActChronoEditor,
  LegalActDeclarationEditor,
  LegalActIncidentEditor,
  LegalActPgDemandsEditor,
  LegalActPlainteEditor,
} from "@/components/portal/legal-acts/LegalActTemplateFieldEditors";

type FieldDef = { type: string; label: string; hint?: string; options?: string[] };
type FieldGroup = { label: string; fields: string[] };
type ModuleDef = { label: string; hint?: string };

type Props = {
  actId: string;
  templateKey: string;
  actTemplate: Pick<LegalActTemplate, "id" | "documentTitle">;
  renderBlocks: LegalActRenderBlocks;
  attorneySignatureHtml: string;
  initialLegalBasisHtml: string;
  fontFaceCss: string;
  templateTitle: string;
  summary: string;
  guidanceTip: string;
  articleBadges: string[];
  initialParams: ProcedureActParams;
  initialTitle: string;
  initialRecipient: string | null;
  initialMatterId: string | null;
  initialMatterLabel: string | null;
  fieldDefs: Record<string, FieldDef>;
  fieldGroups: FieldGroup[];
  moduleKeys: string[];
  moduleDefs: Record<string, ModuleDef>;
  signatureFonts: { family: string }[];
  isDraftPreview?: boolean;
  clientSubmission?: boolean;
};

export function LegalActFormBuilder(props: Props) {
  const {
    actId,
    templateKey,
    actTemplate,
    renderBlocks,
    attorneySignatureHtml,
    initialLegalBasisHtml,
    fontFaceCss,
    templateTitle: _templateTitle,
    summary,
    guidanceTip,
    articleBadges,
    initialParams,
    initialTitle,
    initialRecipient,
    initialMatterId,
    initialMatterLabel,
    fieldDefs,
    fieldGroups,
    moduleKeys,
    moduleDefs,
    signatureFonts,
    isDraftPreview = true,
    clientSubmission = false,
  } = props;

  const toast = useScorpToast();
  const router = useRouter();
  const [splitPane, setSplitPane] = useSplitPreviewPane();
  const [title, setTitle] = useState(initialTitle);
  const [recipientLabel, setRecipientLabel] = useState(initialRecipient ?? "");
  const [matterId, setMatterId] = useState(initialMatterId ?? "");
  const [matterLabel, setMatterLabel] = useState(initialMatterLabel);
  const [params, setParams] = useState<ProcedureActParams>(initialParams);
  const [legalBasisHtml, setLegalBasisHtml] = useState(initialLegalBasisHtml);
  const [busy, setBusy] = useState(false);
  const [discordMemo, setDiscordMemo] = useState<string | null>(null);
  const [pageUrls, setPageUrls] = useState<string[]>([]);
  const [printerUrl, setPrinterUrl] = useState<string | null>(null);
  const visaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visaAbort = useRef<AbortController | null>(null);
  const prevClientForSignatory = useRef(String(initialParams.clientDisplayName ?? "").trim());
  const signatoryManual = useRef(false);

  const modules = params.modules ?? {};
  const showClientSig = Boolean(modules.client_signature || modules.double_signature);

  const previewParams = useMemo(
    () => ({ ...params, recipientLabel }),
    [params, recipientLabel],
  );

  const previewHtml = useMemo(
    () =>
      renderProcedureActHtmlFromBlocks({
        template: actTemplate as LegalActTemplate,
        templateKey,
        params: previewParams,
        blocks: renderBlocks,
        attorneySignatureHtml,
        fontFaceCss,
        legalBasisOverride: legalBasisHtml,
        actTitle: title,
        isDraftPreview,
      }),
    [
      actTemplate,
      attorneySignatureHtml,
      fontFaceCss,
      isDraftPreview,
      legalBasisHtml,
      previewParams,
      renderBlocks,
      templateKey,
      title,
    ],
  );

  const refreshVisaFromServer = useCallback(async () => {
    visaAbort.current?.abort();
    const ac = new AbortController();
    visaAbort.current = ac;
    const res = await fetch(`/api/portal/legal-acts/${actId}/preview`, {
      method: "POST",
      signal: ac.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ params: previewParams }),
    });
    if (!res.ok) {
      if (!ac.signal.aborted) toast.error("Visa des textes : aperçu serveur indisponible.");
      return;
    }
    const html = await res.text();
    const m = html.match(/<div class="visa-block">[\s\S]*?<\/div>/);
    if (m) setLegalBasisHtml(m[0]!);
  }, [actId, previewParams, toast]);

  useEffect(() => {
    if (visaTimer.current) clearTimeout(visaTimer.current);
    visaTimer.current = setTimeout(() => void refreshVisaFromServer(), 200);
    return () => {
      if (visaTimer.current) clearTimeout(visaTimer.current);
    };
  }, [JSON.stringify(params.modules ?? {}), refreshVisaFromServer]);

  useEffect(() => {
    const client = String(params.clientDisplayName ?? "").trim();
    if (!client) return;
    const sig = String(params.clientSignatoryName ?? "").trim();
    const prev = prevClientForSignatory.current;
    if (!signatoryManual.current && (!sig || sig === prev)) {
      setParams((p) => (p.clientSignatoryName === client ? p : { ...p, clientSignatoryName: client }));
    }
    prevClientForSignatory.current = client;
  }, [params.clientDisplayName]);

  const jpegPages = useMemo(
    () =>
      pageUrls.map((src, i) => ({
        src,
        label: pageUrls.length === 1 ? "Document" : `Planche ${i + 1}`,
      })),
    [pageUrls],
  );

  async function saveDraft(extra?: Record<string, unknown>) {
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        recipientLabel: recipientLabel || null,
        matterId: matterId || null,
        params: { ...params, recipientLabel },
        ...extra,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error("Enregistrement impossible.");
      return false;
    }
    toast.success("Brouillon enregistré.");
    return true;
  }

  async function publishJpeg() {
    const issue = legalActPublishIssue(templateKey, previewParams);
    if (issue) {
      toast.error(LEGAL_ACT_PUBLISH_ISSUE_LABELS[issue]);
      return;
    }
    if (!(await saveDraft())) return;
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}/publish-jpeg`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Génération JPEG impossible.");
      return;
    }
    window.dispatchEvent(new Event(PORTAL_ALERTS_REFRESH_EVENT));
    const data = (await res.json()) as {
      pageUrls: string[];
      discordMemo: string;
      printerUrl?: string | null;
    };
    const normalized = data.pageUrls.map((u) => normalizeLegalActPageUrl(u));
    setPageUrls(normalized);
    setDiscordMemo(data.discordMemo);
    setPrinterUrl(data.printerUrl ?? normalized[0] ?? null);
    if (normalized[0]) window.open(normalized[0], "_blank");
    toast.success("JPEG court généré.");
  }

  async function deleteDraft() {
    if (!window.confirm("Supprimer ce brouillon ?")) return;
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Suppression impossible.");
      return;
    }
    toast.success("Acte supprimé.");
    router.push("/portal/tools/legal-acts");
  }

  async function linkMatter(m: { id: string; number: string; title: string }) {
    setMatterId(m.id);
    setMatterLabel(`${m.number} · ${m.title}`);
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        matterId: m.id,
        prefillFromMatter: true,
        params: { ...params, recipientLabel },
      }),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error("Rattachement impossible.");
      return;
    }
    const data = (await res.json()) as { act: { params?: ProcedureActParams } };
    const merged = data.act?.params;
    if (merged && typeof merged === "object") {
      setParams(merged);
      if (merged.recipientLabel) setRecipientLabel(String(merged.recipientLabel));
    }
    toast.success("Affaire rattachée, champs pré-remplis.");
  }

  function setField(key: string, value: unknown) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  function toggleModule(key: string) {
    setParams((p) => ({
      ...p,
      modules: { ...(p.modules ?? {}), [key]: !p.modules?.[key] },
    }));
  }

  function renderField(key: string) {
    if (key === "recipientLabel") return null;
    const freeSender = hasFreeSender(templateKey);
    if (freeSender && key === "clientDisplayName" && resolveSenderMode(params) === "cabinet") return null;
    const baseDef = fieldDefs[key];
    if (!baseDef) return null;
    const def =
      freeSender && key === "clientDisplayName" ? { ...baseDef, label: "Personne représentée" } : baseDef;
    const val = params[key];
    if (def.type === "textarea") {
      return (
        <label key={key} className="block text-sm">
          <span className="text-[var(--scorp-muted)]">{def.label}</span>
          <textarea
            className="mt-1 w-full text-sm"
            rows={4}
            value={String(val ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    if (def.type === "checklist") {
      const checked = (val && typeof val === "object" ? val : {}) as Record<string, boolean>;
      return (
        <fieldset key={key} className="space-y-1 text-sm">
          <legend className="text-[var(--scorp-muted)]">{def.label}</legend>
          {Object.entries(LEGAL_ACT_CHECKLISTS[key] ?? {}).map(([id, label]) => (
            <label key={id} className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={Boolean(checked[id])}
                onChange={(e) => setField(key, { ...checked, [id]: e.target.checked })}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      );
    }
    if (def.type === "boolean") {
      return (
        <label key={key} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={Boolean(val)} onChange={(e) => setField(key, e.target.checked)} />
          {def.label}
        </label>
      );
    }
    if (def.type === "select") {
      return (
        <label key={key} className="block text-sm">
          <span className="text-[var(--scorp-muted)]">{def.label}</span>
          <select
            className="mt-1 w-full text-sm"
            value={String(val ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          >
            {key === "senderMode" ? null : <option value="">—</option>}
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
          <span className="text-[var(--scorp-muted)]">{def.label}</span>
          <input
            type="date"
            className="mt-1 w-full text-sm"
            value={String(val ?? "")}
            onChange={(e) => setField(key, e.target.value)}
          />
        </label>
      );
    }
    return (
      <label key={key} className="block text-sm">
        <span className="text-[var(--scorp-muted)]">{def.label}</span>
        <input className="mt-1 w-full text-sm" value={String(val ?? "")} onChange={(e) => setField(key, e.target.value)} />
      </label>
    );
  }

  const actionBar = (
    <div className="portal-legal-act-sticky-actions sticky bottom-0 z-10 -mx-4 space-y-2 border-t border-[var(--scorp-border)] bg-[var(--scorp-panel)]/95 px-4 py-3 backdrop-blur-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="scorp-btn-primary text-sm" disabled={busy} onClick={() => void saveDraft()}>
          {facadePortalLegalActs.saveDraft}
        </button>
        <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => void publishJpeg()}>
          {facadePortalLegalActs.publishJpeg}
        </button>
        {discordMemo ? (
          <button
            type="button"
            className="text-xs scorp-link"
            onClick={async () => {
              await navigator.clipboard.writeText(discordMemo);
              toast.success("Mémo copié.");
            }}
          >
            {facadePortalLegalActs.copyDiscordMemo}
          </button>
        ) : null}
        {pageUrls.length > 1
          ? pageUrls.map((u, i) => (
              <a key={u} href={u} target="_blank" rel="noreferrer" className="text-xs scorp-link">
                Planche {i + 1}
              </a>
            ))
          : null}
      </div>
      <button
        type="button"
        className="text-xs text-red-400 underline"
        disabled={busy}
        onClick={() => void deleteDraft()}
      >
        Supprimer le brouillon
      </button>
    </div>
  );

  const clientSigPreviewName =
    String(params.clientSignatoryName ?? "").trim() ||
    String(params.clientDisplayName ?? "").trim() ||
    "Nom du client";
  const clientSigFont = cssFontFamily(String(params.clientSignatureFont ?? "Caveat"));

  return (
    <div className="portal-card relative p-4">
      <PortalExportOverlay open={busy} label="Génération de l'acte" />
      <PortalSplitPreviewShell
        pane={splitPane}
        onPaneChange={setSplitPane}
        gridClassName="lg:grid lg:grid-cols-[1fr_460px] lg:gap-6 lg:items-start"
        form={
      <div className="flex min-h-0 flex-col">
        <div className="space-y-4 pb-4">
        <div>
          <p className="text-sm text-white">{summary}</p>
          {guidanceTip ? <p className="mt-1 text-xs text-[var(--scorp-gold)]">{guidanceTip}</p> : null}
          {articleBadges.length > 0 ? (
            <p className="mt-2 flex flex-wrap gap-1">
              {articleBadges.map((b) => (
                <span key={b} className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-[var(--scorp-gold)]">
                  {b}
                </span>
              ))}
            </p>
          ) : null}
        </div>
        <label className="block text-sm">
          <span className="text-[var(--scorp-muted)]">Titre</span>
          <input className="mt-1 w-full text-sm" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="text-[var(--scorp-muted)]">
            {hasFreeSender(templateKey) ? "Destinataire (obligatoire pour publier)" : "Destinataire"}
          </span>
          <input
            className="mt-1 w-full text-sm"
            value={recipientLabel}
            onChange={(e) => {
              const v = e.target.value;
              setRecipientLabel(v);
              setParams((p) => ({ ...p, recipientLabel: v }));
            }}
          />
        </label>
        <EngagementMatterPicker
          matterId={matterId || null}
          matterLabel={matterLabel}
          onLink={linkMatter}
          onUnlink={() => {
            setMatterId("");
            setMatterLabel(null);
            void saveDraft({ matterId: null });
          }}
        />
        {clientSubmission ? (
          <ClientActReviewPanel actId={actId} canReturn={isDraftPreview} />
        ) : (
        <LegalActStaffClientContributePanel
          actId={actId}
          templateKey={templateKey}
          onClientSaved={() => {
            void fetch(`/api/portal/legal-acts/${actId}`)
              .then((r) => r.json())
              .then((data: { act?: { params?: ProcedureActParams } }) => {
                if (data.act?.params) setParams(data.act.params);
              });
          }}
        />
        )}
        <LegalActFormSection title="Présentation">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(params.watermarkEnabled)}
              onChange={(e) => {
                const watermarkEnabled = e.target.checked;
                setParams((p) => ({
                  ...p,
                  watermarkEnabled,
                  // Cocher doit montrer un filigrane tout de suite.
                  ...(watermarkEnabled && (p.watermarkPreset ?? "none") === "none"
                    ? { watermarkPreset: "confidentiel" }
                    : {}),
                }));
              }}
            />
            <span>Filigrane sur le document</span>
          </label>
          <p className="text-[10px] leading-relaxed text-[var(--scorp-muted)]">
            Sans filigrane choisi, l&apos;aperçu brouillon affiche « BROUILLON · NON CERTIFIÉ ».
            Après publication JPEG, seul un filigrane activé apparaît sur le document final.
          </p>
          {params.watermarkEnabled ? (
            <>
              <label className="mt-2 block text-sm">
                <span className="text-[var(--scorp-muted)]">Texte du filigrane</span>
                <select
                  className="mt-1 w-full text-sm"
                  value={String(params.watermarkPreset ?? "none")}
                  onChange={(e) => setField("watermarkPreset", e.target.value)}
                >
                  {Object.entries(WATERMARK_PRESET_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {params.watermarkPreset === "personnalise" ? (
                <label className="mt-2 block text-sm">
                  <span className="text-[var(--scorp-muted)]">Libellé personnalisé (40 car. max)</span>
                  <input
                    className="mt-1 w-full text-sm"
                    maxLength={40}
                    value={String(params.watermarkCustomText ?? "")}
                    onChange={(e) => setField("watermarkCustomText", e.target.value)}
                  />
                </label>
              ) : null}
            </>
          ) : null}
          <label className="mt-2 block text-sm">
            <span className="flex justify-between text-[var(--scorp-muted)]">
              <span>Opacité du filigrane</span>
              <span className="tabular-nums text-[var(--scorp-gold)]">
                {resolveWatermarkOpacity(params.watermarkOpacity)} %
              </span>
            </span>
            <input
              type="range"
              className="mt-1 w-full accent-[var(--scorp-gold)]"
              min={WATERMARK_OPACITY.min}
              max={WATERMARK_OPACITY.max}
              step={5}
              value={resolveWatermarkOpacity(params.watermarkOpacity)}
              onChange={(e) => setField("watermarkOpacity", Number(e.target.value))}
            />
          </label>
        </LegalActFormSection>
        {fieldGroups.map((g) => (
          <LegalActFormSection key={g.label} title={g.label}>
            {g.fields.map((f) => renderField(f))}
          </LegalActFormSection>
        ))}
        {moduleKeys.length > 0 ? (
          <LegalActFormSection title="Modules juridiques">
            {moduleKeys.map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={Boolean(modules[k])} onChange={() => toggleModule(k)} />
                <span>
                  {moduleDefs[k]?.label ?? k}
                  {moduleDefs[k]?.hint ? (
                    <span className="ml-1 text-xs text-[var(--scorp-muted)]">({moduleDefs[k]?.hint})</span>
                  ) : null}
                </span>
              </label>
            ))}
          </LegalActFormSection>
        ) : null}
        {showClientSig ? (
          <LegalActFormSection title="Signature client">
            <label className="block text-sm">
              <span className="text-[var(--scorp-muted)]">Nom signataire</span>
              <input
                className="mt-1 w-full text-sm"
                value={String(params.clientSignatoryName ?? "")}
                onChange={(e) => {
                  signatoryManual.current = true;
                  setField("clientSignatoryName", e.target.value);
                }}
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--scorp-muted)]">Police manuscrite</span>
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
            <div className="rounded-md border border-[var(--scorp-border)] bg-black/30 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--scorp-muted)]">Rendu de la griffe</p>
              <div
                className="mt-2 min-h-[2.5rem] text-2xl text-white"
                dangerouslySetInnerHTML={{
                  __html: renderTypographicSignature(clientSigPreviewName, clientSigFont, { role: "employee" }),
                }}
              />
            </div>
          </LegalActFormSection>
        ) : null}
        {templateKey === "chronologie_factuelle" ? (
          <LegalActChronoEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "declaration_client" ? (
          <LegalActDeclarationEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "pg_prise_en_charge_communication" ? (
          <LegalActPgDemandsEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "plainte_reclamation_331" ? (
          <LegalActPlainteEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "memoire_defense" ? (
          <LegalActChargesEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "biens_mesures" ? (
          <LegalActSeizedAssetsEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "juge_incident" ? (
          <LegalActIncidentEditor params={params} setParams={setParams} />
        ) : null}
        {printerUrl || pageUrls[0] ? (
          <div className="rounded border border-[var(--scorp-gold)]/35 p-3">
            <DeliverableJpegPanel printerUrl={printerUrl} publicJpegUrl={pageUrls[0] ?? null} />
          </div>
        ) : null}
        <Link href="/portal/tools/legal-acts" className="text-xs scorp-link">
          Retour à l&apos;atelier
        </Link>
        </div>
        {actionBar}
      </div>
        }
        preview={
      <div className="portal-doc-preview-pane mt-6 border-[var(--scorp-border)] bg-[var(--scorp-panel)]/40 lg:mt-0">
        <div className="portal-doc-preview-pane__body">
          <div className="portal-doc-preview-stage">
            <LegalActPreviewPane html={previewHtml} jpegPages={jpegPages} />
          </div>
        </div>
      </div>
        }
      />
    </div>
  );
}
