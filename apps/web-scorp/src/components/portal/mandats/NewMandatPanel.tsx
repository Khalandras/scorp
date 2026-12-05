"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClientPartyPicker } from "@/components/portal/mandats/ClientPartyPicker";

type TemplateRow = { id: string; title: string; pole: string; category: string };

export function NewMandatPanel({
  templates,
  allowUnassigned = false,
}: {
  templates: TemplateRow[];
  allowUnassigned?: boolean;
}) {
  const router = useRouter();
  const [orgId, setOrgId] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [unassigned, setUnassigned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    if (!templateId) {
      setError("Choisissez un modèle.");
      return;
    }
    if (!unassigned && !orgId) {
      setError("Choisissez une structure ou cochez « À classer ».");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const body: Record<string, string> = { templateId };
      if (!unassigned && orgId) body.organizationId = orgId;
      const res = await fetch("/api/portal/engagements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        setError("Création impossible.");
        return;
      }
      const data = (await res.json()) as { engagement: { id: string } };
      router.push(`/portal/tools/engagements/${data.engagement.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="portal-card space-y-4 p-4">
      <h2 className="text-sm font-medium text-white">Nouveau mandat</h2>
      {allowUnassigned ? (
        <label className="flex items-center gap-2 text-xs text-[var(--scorp-muted)]">
          <input
            type="checkbox"
            checked={unassigned}
            onChange={(e) => {
              setUnassigned(e.target.checked);
              if (e.target.checked) setOrgId("");
            }}
          />
          Créer sans structure (À classer)
        </label>
      ) : null}
      {!unassigned ? (
        <ClientPartyPicker
          value={orgId}
          onChange={(id) => setOrgId(id)}
          onQuickCreateOrg={() => router.push("/portal/tools/contracts?create=1&tab=structures")}
        />
      ) : null}
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-[var(--scorp-muted)]">Modèle</span>
        <select
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value)}
          className="rounded border border-[var(--scorp-border)] bg-transparent px-3 py-2 text-white"
        >
          <option value="">Choisir…</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </label>
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
      <button
        type="button"
        disabled={busy}
        className="scorp-btn-primary px-4 py-2 text-xs"
        onClick={() => void create()}
      >
        {busy ? "Création…" : "Créer le brouillon"}
      </button>
    </div>
  );
}