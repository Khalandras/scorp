"use client";

import { useRouter } from "next/navigation";
import { COMPENSATION_POLICY_OPTIONS } from "@/lib/contracts/compensation-policy-labels";
import { useMemo, useState } from "react";

type Sector = { id: string; labelFr: string };

const LEGAL_FORMS = [
  { value: "LTD", label: "LTD (société)" },
  { value: "SOLE_PROP", label: "Entreprise individuelle" },
  { value: "FRANCHISE", label: "Franchise" },
  { value: "SUBSIDIARY", label: "Filiale" },
] as const;

type PolicyBySector = Record<string, string>;

type Initial = {
  displayName: string;
  legalName: string;
  addressRp: string;
  defaultSectorId: string;
  legalForm: string;
  compensationPolicy: string;
  representativeName: string;
  ibanPro?: string;
  bankAccountHolder?: string;
};

export function EmployerOrgEditForm({
  orgId,
  sectors,
  defaultPolicyBySector,
  initial,
}: {
  orgId: string;
  sectors: Sector[];
  defaultPolicyBySector: PolicyBySector;
  initial: Initial;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const policyOptions = useMemo(() => COMPENSATION_POLICY_OPTIONS, []);

  function onSectorChange(sectorId: string) {
    const policy =
      (defaultPolicyBySector[sectorId] as (typeof COMPENSATION_POLICY_OPTIONS)[number]["value"] | undefined) ??
      form.compensationPolicy;
    setForm((f) => ({ ...f, defaultSectorId: sectorId, compensationPolicy: policy }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/portal/employer-orgs/${orgId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: form.displayName,
        legalName: form.legalName,
        addressRp: form.addressRp,
        defaultSectorId: form.defaultSectorId,
        legalForm: form.legalForm,
        compensationPolicy: form.compensationPolicy,
        representativeName: form.representativeName,
        ibanPro: form.ibanPro || null,
        bankAccountHolder: form.bankAccountHolder || null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Enregistrement refusé. Vérifiez les champs.");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-fib-3 border-t border-white/10 pt-fib-3">
      <p className="text-xs text-[var(--scorp-muted)]">
        Les prochains CDI utiliseront le secteur et la politique choisis ici. Les brouillons déjà ouverts ne
        changent pas automatiquement.
      </p>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Nom affiché (enseigne)
        <input
          required
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
          value={form.displayName}
          onChange={(e) => setForm({ ...form, displayName: e.target.value })}
        />
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Raison sociale
        <input
          required
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
          value={form.legalName}
          onChange={(e) => setForm({ ...form, legalName: e.target.value })}
        />
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Adresse
        <textarea
          required
          rows={2}
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
          value={form.addressRp}
          onChange={(e) => setForm({ ...form, addressRp: e.target.value })}
        />
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Forme juridique
        <select
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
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
      <label className="block text-xs text-[var(--scorp-muted)]">
        Secteur barème (C.T.S.A.)
        <select
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
          value={form.defaultSectorId}
          onChange={(e) => onSectorChange(e.target.value)}
        >
          {sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.labelFr}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Politique de rémunération (défaut nouveaux contrats)
        <select
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
          value={form.compensationPolicy}
          onChange={(e) =>
            setForm({
              ...form,
              compensationPolicy: e.target.value as (typeof COMPENSATION_POLICY_OPTIONS)[number]["value"],
            })
          }
        >
          {policyOptions.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        {form.compensationPolicy !== "FIXED" ? (
          <span className="mt-1 block text-[10px] text-amber-100/90">
            Les nouveaux contrats incluront une clause de participation ; finalisation impossible sans modèle fixe si vous retirez cette clause.
          </span>
        ) : null}
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Représentant signataire
        <input
          required
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
          value={form.representativeName}
          onChange={(e) => setForm({ ...form, representativeName: e.target.value })}
        />
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        IBAN professionnel (virements)
        <input
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 font-mono text-sm"
          placeholder="LS76 9659 9043"
          value={form.ibanPro ?? ""}
          onChange={(e) => setForm({ ...form, ibanPro: e.target.value })}
        />
      </label>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Titulaire du compte (si différent de la raison sociale)
        <input
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-sm"
          value={form.bankAccountHolder ?? ""}
          onChange={(e) => setForm({ ...form, bankAccountHolder: e.target.value })}
        />
      </label>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <button
        type="submit"
        disabled={saving}
        className="rounded bg-[var(--scorp-gold)]/90 px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
      >
        {saving ? "Enregistrement…" : "Enregistrer la fiche"}
      </button>
    </form>
  );
}