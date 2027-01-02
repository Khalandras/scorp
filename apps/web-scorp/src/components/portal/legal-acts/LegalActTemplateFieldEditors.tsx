"use client";

import type { Dispatch, SetStateAction } from "react";
import { LegalActFormSection } from "@/components/portal/legal-acts/LegalActFormSection";
import { CHARGE_POSITION_LABELS } from "@/lib/legal-acts/legal-act-checklists";
import { ATTACHMENT_KIND_LABELS } from "@/lib/legal-acts/legal-act-field-labels";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";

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
export function LegalActChronoEditor({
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
      <LegalActFormSection title="Séquences chronologiques" count={sequences.length}>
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
      </LegalActFormSection>
      <LegalActFormSection title="Témoins" count={witnesses.filter((w) => w.name?.trim() || w.role?.trim()).length || witnesses.length}>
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
      </LegalActFormSection>
      <LegalActFormSection title="Pièces">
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
            {ATTACHMENT_KIND_LABELS[k] ?? k}
          </label>
        ))}
        <input
          className="w-full text-sm"
          placeholder="Autre pièce"
          value={String(params.attachmentFree ?? "")}
          onChange={(e) => setParams((p) => ({ ...p, attachmentFree: e.target.value }))}
        />
      </LegalActFormSection>
    </>
  );
}

export function LegalActDeclarationEditor({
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
    <LegalActFormSection title="Déclaration client">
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
    </LegalActFormSection>
  );
}

export function LegalActPgDemandsEditor({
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
    <LegalActFormSection title="Demandes PG (8)">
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
    </LegalActFormSection>
  );
}

export function LegalActPlainteEditor({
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
    <LegalActFormSection title="Griefs 331">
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
    </LegalActFormSection>
  );
}

export function LegalActIncidentEditor({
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
    <LegalActFormSection title="Rubriques incident">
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
    </LegalActFormSection>
  );
}

export function LegalActChargesEditor({
  params,
  setParams,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
}) {
  const charges = params.chargeDiscussions ?? [];

  function update(index: number, patch: { charge?: string; position?: string; argument?: string }) {
    setParams((p) => ({
      ...p,
      chargeDiscussions: (p.chargeDiscussions ?? []).map((c, i) => (i === index ? { ...c, ...patch } : c)),
    }));
  }

  return (
    <LegalActFormSection title="Discussion chef par chef" count={charges.length}>
      {charges.map((c, i) => (
        <div key={i} className="space-y-2 border-b border-[var(--scorp-border)] pb-3 text-sm">
          <input
            className="w-full"
            aria-label={`Chef d'accusation ${i + 1}`}
            placeholder="Chef d'accusation"
            value={c.charge ?? ""}
            onChange={(e) => update(i, { charge: e.target.value })}
          />
          <select
            className="w-full"
            aria-label={`Position sur le chef ${i + 1}`}
            value={c.position || "contestation"}
            onChange={(e) => update(i, { position: e.target.value })}
          >
            {Object.entries(CHARGE_POSITION_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <textarea
            className="w-full"
            rows={4}
            aria-label={`Argumentation sur le chef ${i + 1}`}
            placeholder="Argumentation"
            value={c.argument ?? ""}
            onChange={(e) => update(i, { argument: e.target.value })}
          />
          <button
            type="button"
            className="text-xs text-red-400 underline"
            onClick={() =>
              setParams((p) => ({
                ...p,
                chargeDiscussions: (p.chargeDiscussions ?? []).filter((_, j) => j !== i),
              }))
            }
          >
            Retirer ce chef
          </button>
        </div>
      ))}
      <button
        type="button"
        className="scorp-link text-xs"
        onClick={() =>
          setParams((p) => ({
            ...p,
            chargeDiscussions: [
              ...(p.chargeDiscussions ?? []),
              { charge: "", position: "contestation", argument: "" },
            ],
          }))
        }
      >
        Ajouter un chef
      </button>
    </LegalActFormSection>
  );
}

const ASSET_FIELDS = [
  ["item", "Bien saisi"],
  ["place", "Lieu de saisie"],
  ["right", "Droit invoqué : propriétaire, détenteur légitime…"],
] as const;

export function LegalActSeizedAssetsEditor({
  params,
  setParams,
}: {
  params: ProcedureActParams;
  setParams: Dispatch<SetStateAction<ProcedureActParams>>;
}) {
  const assets = params.seizedAssets ?? [];

  return (
    <LegalActFormSection title="Biens concernés" count={assets.length}>
      {assets.map((a, i) => (
        <div key={i} className="space-y-2 border-b border-[var(--scorp-border)] pb-3 text-sm">
          {ASSET_FIELDS.map(([field, label]) => (
            <input
              key={field}
              className="w-full"
              aria-label={`${label}, bien ${i + 1}`}
              placeholder={label}
              value={a[field] ?? ""}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  seizedAssets: (p.seizedAssets ?? []).map((x, j) =>
                    j === i ? { ...x, [field]: e.target.value } : x,
                  ),
                }))
              }
            />
          ))}
          <button
            type="button"
            className="text-xs text-red-400 underline"
            onClick={() =>
              setParams((p) => ({ ...p, seizedAssets: (p.seizedAssets ?? []).filter((_, j) => j !== i) }))
            }
          >
            Retirer ce bien
          </button>
        </div>
      ))}
      <button
        type="button"
        className="scorp-link text-xs"
        onClick={() =>
          setParams((p) => ({
            ...p,
            seizedAssets: [...(p.seizedAssets ?? []), { item: "", place: "", right: "" }],
          }))
        }
      >
        Ajouter un bien
      </button>
    </LegalActFormSection>
  );
}
