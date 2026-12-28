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

export function EmployerOrgForm({
  sectors,
  staff,
  defaultPolicyBySector,
  clientRecordId,
  defaultSkipPatron = false,
}: {
  sectors: Sector[];
  staff: boolean;
  defaultPolicyBySector: PolicyBySector;
  clientRecordId?: string;
  defaultSkipPatron?: boolean;
}) {
  const router = useRouter();
  const initialSector = sectors[0]?.id ?? "restaurant";
  const [form, setForm] = useState({
    displayName: "",
    legalName: "",
    addressRp: "",
    defaultSectorId: initialSector,
    legalForm: "LTD" as (typeof LEGAL_FORMS)[number]["value"],
    compensationPolicy: (defaultPolicyBySector[initialSector] ?? "BASE_PLUS_PARTICIPATION") as
      (typeof COMPENSATION_POLICY_OPTIONS)[number]["value"],
    representativeName: "",
    ibanPro: "",
    bankAccountHolder: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [skipPatronLater, setSkipPatronLater] = useState(staff && defaultSkipPatron);

  const policyOptions = useMemo(() => COMPENSATION_POLICY_OPTIONS, []);

  function onSectorChange(sectorId: string) {
    const policy =
      (defaultPolicyBySector[sectorId] as (typeof COMPENSATION_POLICY_OPTIONS)[number]["value"] | undefined) ??
      "BASE_PLUS_PARTICIPATION";
    setForm((f) => ({ ...f, defaultSectorId: sectorId, compensationPolicy: policy }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/portal/employer-orgs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        clientRecordId,
        skipOwner: staff && skipPatronLater,
      }),
    });
    if (!res.ok) {
      setError("Création refusée. Vérifiez les champs.");
      return;
    }
    router.refresh();
    setForm({
      displayName: "",
      legalName: "",
      addressRp: "",
      defaultSectorId: initialSector,
      legalForm: "LTD",
      compensationPolicy: (defaultPolicyBySector[initialSector] ?? "BASE_PLUS_PARTICIPATION") as
        (typeof COMPENSATION_POLICY_OPTIONS)[number]["value"],
      representativeName: "",
      ibanPro: "",
      bankAccountHolder: "",
    });
  }

  return (
    <form onSubmit={submit} className="portal-card space-fib-3 p-fib-3">
      {staff && (
        <>
          <p className="text-xs text-[var(--scorp-muted)]">
            Création cabinet : vous pouvez laisser le patron non assigné et le rattacher au dossier client plus tard.
          </p>
          <label className="flex items-center gap-2 text-xs text-white/90">
            <input
              type="checkbox"
              checked={skipPatronLater}
              onChange={(e) => setSkipPatronLater(e.target.checked)}
            />
            Patron assigné plus tard
          </label>
        </>
      )}
      <div className="grid gap-3 md:grid-cols-2">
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
        <label className="block text-xs text-[var(--scorp-muted)] md:col-span-2">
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
      </div>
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
        IBAN professionnel (optionnel)
        <input
          className="mt-1 w-full rounded border border-white/10 bg-black/30 px-3 py-2 font-mono text-sm"
          placeholder="LS76 9659 9043"
          value={form.ibanPro}
          onChange={(e) => setForm({ ...form, ibanPro: e.target.value })}
        />
      </label>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <button type="submit" className="rounded bg-[var(--scorp-gold)]/90 px-4 py-2 text-sm font-medium text-black">
        Enregistrer l&apos;employeur
      </button>
    </form>
  );
}