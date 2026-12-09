"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { facadeOnboarding } from "@/content/facade";
import { ORG_GRANTS_CEO, getOrgAccessSummary } from "@/lib/org/grants";

type Sector = { id: string; labelFr: string };

const LEGAL_FORMS = [
  { value: "LTD", label: "LTD (société)" },
  { value: "SOLE_PROP", label: "Entreprise individuelle" },
  { value: "FRANCHISE", label: "Franchise" },
  { value: "SUBSIDIARY", label: "Filiale" },
] as const;

const BADGE_LABELS: Record<string, string> = {
  mandats_gestion: "Mandats cabinet",
  cdi_gestion: "Contrats de personnel",
  b2b_signature: "Conventions inter-sociétés",
  affaires_org: "Affaires de la structure",
  gouvernance_membres: "Gestion des accès",
};

export function CreateEmployerOrgForm({
  sectors,
  defaultRepresentativeName,
}: {
  sectors: Sector[];
  defaultRepresentativeName: string;
}) {
  const router = useRouter();
  const initialSector = sectors[0]?.id ?? "restaurant";
  const [form, setForm] = useState({
    displayName: "",
    legalName: "",
    addressRp: "",
    defaultSectorId: initialSector,
    legalForm: "LTD" as (typeof LEGAL_FORMS)[number]["value"],
    representativeName: defaultRepresentativeName,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [donePath, setDonePath] = useState<string | null>(null);

  const preview = getOrgAccessSummary({
    orgRole: "CEO",
    status: "ACTIVE",
    grants: ORG_GRANTS_CEO,
    userId: "preview",
    ownerUserId: "preview",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/portal/onboarding/create-org", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      nextPath?: string;
    };
    if (!res.ok) {
      setError(data.error === "rate_limited" ? facadeOnboarding.createOrgRateLimited : facadeOnboarding.createOrgError);
      return;
    }
    const path = data.nextPath ?? "/portal/tools/contracts";
    setDonePath(path);
    router.refresh();
  }

  if (donePath) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[var(--scorp-gold)]">{facadeOnboarding.createOrgSuccess}</p>
        <ul className="flex flex-wrap gap-2 text-xs text-[var(--scorp-muted)]">
          {preview.badges
            .filter((b) => BADGE_LABELS[b])
            .map((b) => (
              <li key={b} className="rounded border border-white/15 px-2 py-1 text-white/90">
                {BADGE_LABELS[b]}
              </li>
            ))}
        </ul>
        <Link href={donePath} className="scorp-btn-primary inline-flex text-sm">
          {facadeOnboarding.createOrgOpenDossier}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-xs text-[var(--scorp-muted)]">{facadeOnboarding.createOrgLead}</p>
      <label className="block text-sm">
        Nom commercial
        <input
          required
          className="scorp-field mt-1 w-full"
          value={form.displayName}
          onChange={(e) => setForm({ ...form, displayName: e.target.value })}
        />
      </label>
      <label className="block text-sm">
        Raison sociale
        <input
          required
          className="scorp-field mt-1 w-full"
          value={form.legalName}
          onChange={(e) => setForm({ ...form, legalName: e.target.value })}
        />
      </label>
      <label className="block text-sm">
        Adresse du siège
        <textarea
          required
          rows={2}
          className="scorp-field mt-1 w-full"
          value={form.addressRp}
          onChange={(e) => setForm({ ...form, addressRp: e.target.value })}
        />
      </label>
      <label className="block text-sm">
        Secteur
        <select
          className="scorp-field mt-1 w-full"
          value={form.defaultSectorId}
          onChange={(e) => setForm({ ...form, defaultSectorId: e.target.value })}
        >
          {sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.labelFr}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Forme juridique
        <select
          className="scorp-field mt-1 w-full"
          value={form.legalForm}
          onChange={(e) =>
            setForm({ ...form, legalForm: e.target.value as (typeof LEGAL_FORMS)[number]["value"] })
          }
        >
          {LEGAL_FORMS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Représentant signataire
        <input
          required
          className="scorp-field mt-1 w-full"
          value={form.representativeName}
          onChange={(e) => setForm({ ...form, representativeName: e.target.value })}
        />
      </label>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      <button type="submit" disabled={busy} className="scorp-btn-primary w-fit text-sm disabled:opacity-50">
        {facadeOnboarding.createOrgSubmit}
      </button>
    </form>
  );
}