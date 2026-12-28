"use client";

import { useState } from "react";

export function EmployeeInviteCompleteForm({
  token,
  initialCivility,
  initialFullName,
}: {
  token: string;
  initialCivility: string;
  initialFullName: string;
}) {
  const [civility, setCivility] = useState(initialCivility || "M.");
  const [fullName, setFullName] = useState(initialFullName);
  const [phoneRp, setPhoneRp] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [ibanPersonal, setIbanPersonal] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/public/contracts/employee-invite/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        civility,
        fullName,
        phoneRp: phoneRp || undefined,
        birthDate: birthDate || undefined,
        ibanPersonal: ibanPersonal || undefined,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Envoi refusé. Vérifiez le formulaire ou demandez un nouveau lien.");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <p className="rounded border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        Merci. Vos informations ont été transmises au cabinet S·CORP pour la préparation du contrat.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-fib-3 rounded border border-neutral-200 bg-white p-fib-4 shadow-sm">
      <p className="text-sm text-neutral-600">
        Complétez uniquement vos coordonnées. Le cabinet finalisera le contrat.
      </p>
      <label className="block text-sm">
        Civilité
        <select
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          value={civility}
          onChange={(e) => setCivility(e.target.value)}
        >
          <option value="M.">M.</option>
          <option value="Mme">Mme</option>
          <option value="Mlle">Mlle</option>
        </select>
      </label>
      <label className="block text-sm">
        Nom complet
        <input
          required
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        Téléphone (optionnel)
        <input
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          value={phoneRp}
          onChange={(e) => setPhoneRp(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        IBAN personnel (optionnel, virements paie)
        <input
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 font-mono text-sm"
          placeholder="LS76 9659 9043"
          value={ibanPersonal}
          onChange={(e) => setIbanPersonal(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        Date de naissance (optionnel)
        <input
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          placeholder="JJ/MM/AAAA"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
        />
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded bg-neutral-900 px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {busy ? "Envoi…" : "Transmettre au cabinet"}
      </button>
    </form>
  );
}