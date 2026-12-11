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
import { LegalActPreviewPane } from "@/components/portal/legal-acts/LegalActPreviewPane";
import { cssFontFamily } from "@/lib/contracts/css-font-family";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import {
  renderProcedureActHtmlFromBlocks,
  type LegalActRenderBlocks,
} from "@/lib/legal-acts/legal-act-render-core";
import type { LegalActTemplate } from "@/lib/legal-acts/legal-act-registry";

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
};

const ABUSE_KEYS: { key: string; label: string }[] = [
  { key: "retention_no_judge", label: "Rétention sans juge" },
  { key: "interrogation_no_counsel", label: "Interrogatoire sans avocat" },
  { key: "miranda_incomplete", label: "Miranda incomplet" },
  { key: "night_pressure", label: "Pressions nocturnes" },
  { key: "seizure_no_warrant", label: "Saisie sans mandat" },
  { key: "ankle_no_order", label: "Bracelet sans ordonnance" },
];

const ATTACHMENT_KEYS = ["sms", "releves", "ems", "photos", "ecrits"] as const;

const PG_DEMAND_DEFAULTS = [
  "Confirmation écrite des chefs retenus",
  "Communication intégrale du dossier",
  "Copie des PV et enregistrements",
  "Identité des enquêteurs",
  "Statut de la garde à vue / rétention",
  "Accès aux pièces saisies",
  "Calendrier des actes d'enquête",
  "Réponse motivée sous délai",
];

const GRIEVANCE_DEFAULTS = [
  "Violences ou pressions",
  "Garde à vue irrégulière",
  "Perquisitions illégales",
  "Violation des droits de la défense",
];

const INCIDENT_RUBRICS = [
  { key: "exclusion_preuve", label: "Exclusion de preuve" },
  { key: "nullite_gav", label: "Nullité garde à vue" },
  { key: "controle_legalite", label: "Contrôle légalité détention" },
  { key: "communication_piece", label: "Communication de pièces" },
];

export function LegalActFormBuilder(props: Props) {
  const {
    actId,
    templateKey,
    actTemplate,
    renderBlocks,
    attorneySignatureHtml,
    initialLegalBasisHtml,
    fontFaceCss,
    templateTitle,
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
  } = props;

  const toast = useScorpToast();
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [recipientLabel, setRecipientLabel] = useState(initialRecipient ?? "");
  const [matterId, setMatterId] = useState(initialMatterId ?? "");
  const [matterLabel, setMatterLabel] = useState(initialMatterLabel);
  const [params, setParams] = useState<ProcedureActParams>(initialParams);
  const [legalBasisHtml, setLegalBasisHtml] = useState(initialLegalBasisHtml);
  const [busy, setBusy] = useState(false);
  const [discordMemo, setDiscordMemo] = useState<string | null>(null);
  const [pageUrls, setPageUrls] = useState<string[]>([]);
  const visaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visaAbort = useRef<AbortController | null>(null);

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
      }),
    [
      actTemplate,
      attorneySignatureHtml,
      fontFaceCss,
      legalBasisHtml,
      previewParams,
      renderBlocks,
      templateKey,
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
    await saveDraft();
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}/publish-jpeg`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Génération JPEG impossible.");
      return;
    }
    const data = (await res.json()) as { pageUrls: string[]; discordMemo: string };
    setPageUrls(data.pageUrls);
    setDiscordMemo(data.discordMemo);
    if (data.pageUrls[0]) window.open(data.pageUrls[0], "_blank");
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
      body: JSON.stringify({ matterId: m.id, prefillFromMatter: true }),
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
    const def = fieldDefs[key];
    if (!def) return null;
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
            <option value="">—</option>
            {(def.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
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

  return (
    <div className="portal-card relative p-4 lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:gap-6">
      <PortalExportOverlay open={busy} label="Génération de l'acte" />
      <div className="space-y-4">
        <div>
          <p className="text-xs text-[var(--scorp-muted)]">{templateTitle}</p>
          <p className="mt-1 text-sm text-white">{summary}</p>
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
          <span className="text-[var(--scorp-muted)]">Destinataire</span>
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
        {fieldGroups.map((g) => (
          <fieldset key={g.label} className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
            <legend className="px-1 text-xs text-[var(--scorp-gold)]">{g.label}</legend>
            {g.fields.map((f) => renderField(f))}
          </fieldset>
        ))}
        {moduleKeys.length > 0 ? (
          <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
            <legend className="px-1 text-xs text-[var(--scorp-gold)]">Modules juridiques</legend>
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
          </fieldset>
        ) : null}
        {showClientSig ? (
          <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
            <legend className="px-1 text-xs text-[var(--scorp-gold)]">Signature client</legend>
            <label className="block text-sm">
              <span className="text-[var(--scorp-muted)]">Nom signataire</span>
              <input
                className="mt-1 w-full text-sm"
                value={String(params.clientSignatoryName ?? "")}
                onChange={(e) => setField("clientSignatoryName", e.target.value)}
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
            <p
              className="text-xl text-white"
              style={{ fontFamily: cssFontFamily(String(params.clientSignatureFont ?? "Caveat")) }}
            >
              {String(params.clientSignatoryName || params.clientDisplayName || "Aperçu signature")}
            </p>
          </fieldset>
        ) : null}
        {templateKey === "chronologie_factuelle" ? <ChronoEditor params={params} setParams={setParams} /> : null}
        {templateKey === "declaration_client" ? <DeclarationEditor params={params} setParams={setParams} /> : null}
        {templateKey === "pg_prise_en_charge_communication" ? (
          <PgDemandsEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "plainte_reclamation_331" ? <PlainteEditor params={params} setParams={setParams} /> : null}
        {templateKey === "juge_incident" ? <IncidentEditor params={params} setParams={setParams} /> : null}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="scorp-btn-primary text-sm" disabled={busy} onClick={() => void saveDraft()}>
            {facadePortalLegalActs.saveDraft}
          </button>
          <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => void publishJpeg()}>
            {facadePortalLegalActs.publishJpeg}
          </button>
          <button type="button" className="text-xs text-red-400 underline" disabled={busy} onClick={() => void deleteDraft()}>
            Supprimer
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
          {pageUrls.map((u, i) => (
            <a key={u} href={u} target="_blank" rel="noreferrer" className="text-xs scorp-link">
              Planche {i + 1}
            </a>
          ))}
        </div>
        <Link href="/portal/tools/legal-acts" className="text-xs scorp-link">
          Retour à l&apos;atelier
        </Link>
      </div>
      <div className="sticky top-20 mt-6 max-h-[calc(100vh-6rem)] overflow-auto rounded border border-[var(--scorp-border)] bg-black/30 lg:mt-0">
        <LegalActPreviewPane html={previewHtml} />
      </div>
    </div>
  );
}

function ChronoEditor({
  params,
  setParams,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
}) {
  const sequences = params.sequences ?? [];
  const witnesses = params.witnesses ?? [{ name: "", role: "" }];
  const kinds = params.attachmentKinds ?? {};

  return (
    <>
      <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
        <legend className="px-1 text-xs text-[var(--scorp-gold)]">Séquences chronologiques</legend>
        <button
          type="button"
          className="text-xs scorp-link"
          onClick={() =>
            setParams((p) => ({
              ...p,
              sequences: [
                ...(p.sequences ?? []),
                { label: "Nouvelle séquence", entries: [{ time: "", place: "", fact: "", tag: "" }] },
              ],
            }))
          }
        >
          Ajouter une séquence
        </button>
        {sequences.map((seq, si) => (
          <div key={si} className="rounded border border-[var(--scorp-border)] p-2 text-xs">
            <input
              className="mb-2 w-full"
              value={seq.label}
              onChange={(e) => {
                const next = [...sequences];
                next[si] = { ...seq, label: e.target.value };
                setParams((p) => ({ ...p, sequences: next }));
              }}
            />
            {(seq.entries ?? []).map((en, ei) => (
              <div key={ei} className="mb-1 grid gap-1 sm:grid-cols-4">
                <input
                  placeholder="Heure"
                  value={en.time ?? ""}
                  onChange={(e) => {
                    const next = [...sequences];
                    const entries = [...(seq.entries ?? [])];
                    entries[ei] = { ...en, time: e.target.value };
                    next[si] = { ...seq, entries };
                    setParams((p) => ({ ...p, sequences: next }));
                  }}
                />
                <input
                  placeholder="Lieu"
                  value={en.place ?? ""}
                  onChange={(e) => {
                    const next = [...sequences];
                    const entries = [...(seq.entries ?? [])];
                    entries[ei] = { ...en, place: e.target.value };
                    next[si] = { ...seq, entries };
                    setParams((p) => ({ ...p, sequences: next }));
                  }}
                />
                <input
                  className="sm:col-span-2"
                  placeholder="Fait"
                  value={en.fact ?? ""}
                  onChange={(e) => {
                    const next = [...sequences];
                    const entries = [...(seq.entries ?? [])];
                    entries[ei] = { ...en, fact: e.target.value };
                    next[si] = { ...seq, entries };
                    setParams((p) => ({ ...p, sequences: next }));
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </fieldset>
      <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
        <legend className="px-1 text-xs text-[var(--scorp-gold)]">Témoins</legend>
        {witnesses.map((w, wi) => (
          <div key={wi} className="grid gap-2 sm:grid-cols-2">
            <input
              placeholder="Nom"
              value={w.name ?? ""}
              onChange={(e) => {
                const next = [...witnesses];
                next[wi] = { ...w, name: e.target.value };
                setParams((p) => ({ ...p, witnesses: next }));
              }}
            />
            <input
              placeholder="Rôle / lien"
              value={w.role ?? ""}
              onChange={(e) => {
                const next = [...witnesses];
                next[wi] = { ...w, role: e.target.value };
                setParams((p) => ({ ...p, witnesses: next }));
              }}
            />
          </div>
        ))}
        <button
          type="button"
          className="text-xs scorp-link"
          onClick={() => setParams((p) => ({ ...p, witnesses: [...(p.witnesses ?? []), { name: "", role: "" }] }))}
        >
          Ajouter un témoin
        </button>
      </fieldset>
      <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
        <legend className="px-1 text-xs text-[var(--scorp-gold)]">Pièces</legend>
        {ATTACHMENT_KEYS.map((k) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(kinds[k])}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  attachmentKinds: { ...(p.attachmentKinds ?? {}), [k]: e.target.checked },
                }))
              }
            />
            {k}
          </label>
        ))}
        <input
          className="w-full text-sm"
          placeholder="Autre pièce"
          value={String(params.attachmentFree ?? "")}
          onChange={(e) => setParams((p) => ({ ...p, attachmentFree: e.target.value }))}
        />
      </fieldset>
    </>
  );
}

function DeclarationEditor({
  params,
  setParams,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
}) {
  const denials = params.denials ?? [];
  const abuseFlags = params.abuseFlags ?? {};
  const requests = params.numberedRequests ?? [{ text: "" }];

  return (
    <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
      <legend className="px-1 text-xs text-[var(--scorp-gold)]">Déclaration client</legend>
      <button
        type="button"
        className="text-xs scorp-link"
        onClick={() => setParams((p) => ({ ...p, denyAllFacts: true }))}
      >
        Je ne reconnais aucun des faits reprochés
      </button>
      <textarea
        className="w-full text-sm"
        rows={3}
        placeholder="Contexte / reconnaissance partielle"
        value={String(params.recognizedFacts ?? "")}
        onChange={(e) => setParams((p) => ({ ...p, recognizedFacts: e.target.value, denyAllFacts: false }))}
      />
      {denials.map((d, i) => (
        <input
          key={i}
          className="w-full text-sm"
          value={d}
          onChange={(e) => {
            const next = [...denials];
            next[i] = e.target.value;
            setParams((p) => ({ ...p, denials: next }));
          }}
        />
      ))}
      <button
        type="button"
        className="text-xs scorp-link"
        onClick={() => setParams((p) => ({ ...p, denials: [...(p.denials ?? []), ""] }))}
      >
        Ajouter un déni
      </button>
      <div className="mt-2 space-y-1">
        {ABUSE_KEYS.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(abuseFlags[key])}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  abuseFlags: { ...(p.abuseFlags ?? {}), [key]: e.target.checked },
                }))
              }
            />
            {label}
          </label>
        ))}
      </div>
      <p className="text-xs text-[var(--scorp-muted)]">Demandes numérotées</p>
      {requests.map((r, i) => (
        <input
          key={i}
          className="w-full text-sm"
          value={r.text ?? ""}
          onChange={(e) => {
            const next = [...requests];
            next[i] = { text: e.target.value };
            setParams((p) => ({ ...p, numberedRequests: next }));
          }}
        />
      ))}
      <button
        type="button"
        className="text-xs scorp-link"
        onClick={() => setParams((p) => ({ ...p, numberedRequests: [...(p.numberedRequests ?? []), { text: "" }] }))}
      >
        Ajouter une demande
      </button>
    </fieldset>
  );
}

function PgDemandsEditor({
  params,
  setParams,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
}) {
  const demands =
    params.demands ??
    PG_DEMAND_DEFAULTS.map((wording) => ({ enabled: true, wording }));

  return (
    <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
      <legend className="px-1 text-xs text-[var(--scorp-gold)]">Demandes PG (8)</legend>
      {demands.slice(0, 8).map((d, i) => (
        <div key={i} className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={d.enabled !== false}
            onChange={(e) => {
              const next = [...demands];
              next[i] = { ...d, enabled: e.target.checked };
              setParams((p) => ({ ...p, demands: next }));
            }}
          />
          <input
            className="flex-1"
            value={d.wording ?? ""}
            onChange={(e) => {
              const next = [...demands];
              next[i] = { ...d, wording: e.target.value };
              setParams((p) => ({ ...p, demands: next }));
            }}
          />
        </div>
      ))}
    </fieldset>
  );
}

function PlainteEditor({
  params,
  setParams,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
}) {
  const grievances =
    params.grievances ??
    GRIEVANCE_DEFAULTS.map((text) => ({ enabled: false, text }));

  return (
    <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
      <legend className="px-1 text-xs text-[var(--scorp-gold)]">Griefs 331</legend>
      {grievances.map((g, i) => (
        <div key={i} className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={Boolean(g.enabled)}
            onChange={(e) => {
              const next = [...grievances];
              next[i] = { ...g, enabled: e.target.checked };
              setParams((p) => ({ ...p, grievances: next }));
            }}
          />
          <input
            className="flex-1"
            value={g.text ?? ""}
            onChange={(e) => {
              const next = [...grievances];
              next[i] = { ...g, text: e.target.value };
              setParams((p) => ({ ...p, grievances: next }));
            }}
          />
        </div>
      ))}
    </fieldset>
  );
}

function IncidentEditor({
  params,
  setParams,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
}) {
  const rubrics =
    params.incidentRubrics ??
    INCIDENT_RUBRICS.map((r) => ({ enabled: false, key: r.key, detail: "" }));

  return (
    <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
      <legend className="px-1 text-xs text-[var(--scorp-gold)]">Rubriques incident</legend>
      {rubrics.map((r, i) => (
        <div key={i} className="space-y-1 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(r.enabled)}
              onChange={(e) => {
                const next = [...rubrics];
                next[i] = { ...r, enabled: e.target.checked };
                setParams((p) => ({ ...p, incidentRubrics: next }));
              }}
            />
            {INCIDENT_RUBRICS.find((x) => x.key === r.key)?.label ?? r.key}
          </label>
          <input
            className="w-full text-xs"
            placeholder="Précisions"
            value={r.detail ?? ""}
            onChange={(e) => {
              const next = [...rubrics];
              next[i] = { ...r, detail: e.target.value };
              setParams((p) => ({ ...p, incidentRubrics: next }));
            }}
          />
        </div>
      ))}
    </fieldset>
  );
}