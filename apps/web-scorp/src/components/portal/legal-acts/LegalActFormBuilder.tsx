"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { facadePortalLegalActs } from "@/content/facade";
import { PortalExportOverlay } from "@/components/motion/PortalExportOverlay";
import { useScorpToast } from "@/components/motion/PortalMotionPrimitives";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

type FieldDef = { type: string; label: string; hint?: string; options?: string[] };
type FieldGroup = { label: string; fields: string[] };
type ModuleDef = { label: string; hint?: string };

type Props = {
  actId: string;
  templateKey: string;
  templateTitle: string;
  initialParams: ProcedureActParams;
  initialTitle: string;
  initialRecipient: string | null;
  initialMatterId: string | null;
  fieldDefs: Record<string, FieldDef>;
  fieldGroups: FieldGroup[];
  moduleKeys: string[];
  moduleDefs: Record<string, ModuleDef>;
};

export function LegalActFormBuilder({
  actId,
  templateKey,
  templateTitle,
  initialParams,
  initialTitle,
  initialRecipient,
  initialMatterId,
  fieldDefs,
  fieldGroups,
  moduleKeys,
  moduleDefs,
}: Props) {
  const toast = useScorpToast();
  const [title, setTitle] = useState(initialTitle);
  const [recipientLabel, setRecipientLabel] = useState(initialRecipient ?? "");
  const [matterId, setMatterId] = useState(initialMatterId ?? "");
  const [params, setParams] = useState<ProcedureActParams>(initialParams);
  const [previewHtml, setPreviewHtml] = useState("");
  const [busy, setBusy] = useState(false);
  const [discordMemo, setDiscordMemo] = useState<string | null>(null);
  const [pageUrls, setPageUrls] = useState<string[]>([]);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const modules = params.modules ?? {};

  const refreshPreview = useCallback(async () => {
    const res = await fetch(`/api/portal/legal-acts/${actId}/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ params: { ...params, recipientLabel } }),
    });
    if (!res.ok) return;
    setPreviewHtml(await res.text());
  }, [actId, params, recipientLabel]);

  useEffect(() => {
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(() => void refreshPreview(), 550);
    return () => {
      if (previewTimer.current) clearTimeout(previewTimer.current);
    };
  }, [refreshPreview]);

  async function saveDraft() {
    setBusy(true);
    const res = await fetch(`/api/portal/legal-acts/${actId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        recipientLabel: recipientLabel || null,
        matterId: matterId || null,
        params: { ...params, recipientLabel },
      }),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error("Enregistrement impossible.");
      return;
    }
    toast.success("Brouillon enregistré.");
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
          <input
            type="checkbox"
            checked={Boolean(val)}
            onChange={(e) => setField(key, e.target.checked)}
          />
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
        <input
          className="mt-1 w-full text-sm"
          value={String(val ?? "")}
          onChange={(e) => setField(key, e.target.value)}
        />
      </label>
    );
  }

  return (
    <div className="portal-card relative p-4 lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:gap-6">
      <PortalExportOverlay open={busy} label="Génération de l'acte" />
      <div className="space-y-4">
        <p className="text-xs text-[var(--scorp-muted)]">{templateTitle}</p>
        <label className="block text-sm">
          <span className="text-[var(--scorp-muted)]">Titre</span>
          <input className="mt-1 w-full text-sm" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="text-[var(--scorp-muted)]">Destinataire</span>
          <input
            className="mt-1 w-full text-sm"
            value={recipientLabel}
            onChange={(e) => setRecipientLabel(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-[var(--scorp-muted)]">ID affaire (optionnel)</span>
          <input
            className="mt-1 w-full font-mono text-xs"
            value={matterId}
            onChange={(e) => setMatterId(e.target.value)}
            placeholder="cuid affaire"
          />
        </label>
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
                {moduleDefs[k]?.label ?? k}
              </label>
            ))}
          </fieldset>
        ) : null}
        {templateKey === "chronologie_factuelle" ? (
          <ChronoEditor params={params} setParams={setParams} />
        ) : null}
        {templateKey === "declaration_client" ? (
          <DeclarationEditor params={params} setParams={setParams} />
        ) : null}
        <div className="flex flex-wrap gap-2">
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
        {previewHtml ? (
          <iframe title="Aperçu acte" className="min-h-[70vh] w-full bg-white" srcDoc={previewHtml} />
        ) : (
          <p className="p-4 text-sm text-[var(--scorp-muted)]">Aperçu…</p>
        )}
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
  return (
    <fieldset className="space-y-2 rounded border border-[var(--scorp-border)] p-3">
      <legend className="px-1 text-xs text-[var(--scorp-gold)]">Séquences chronologiques</legend>
      <button
        type="button"
        className="text-xs scorp-link"
        onClick={() =>
          setParams((p) => ({
            ...p,
            sequences: [...(p.sequences ?? []), { label: "Nouvelle séquence", entries: [{ time: "", place: "", fact: "", tag: "" }] }],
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
    </fieldset>
  );
}