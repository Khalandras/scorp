"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  honorairesActesCabinet,
  honorairesForfaitsEntreprise,
  honorairesForfaitsParticulier,
  honorairesMissionPenaleLegacy,
  honorairesSocleGav,
  honorairesDureeInitialeSemaines,
  formatUsd,
} from "@/content/honoraires";
import { buildHonorairesContactHref } from "@/lib/honoraires/contact-preset";
import type { HonorairesPageProfile } from "@/lib/honoraires/honoraires-profile-filter";

export function HonorairesSimulator({ profile }: { profile: HonorairesPageProfile }) {
  const [partForfait, setPartForfait] = useState(honorairesForfaitsParticulier[0]!.id);
  const [entForfait, setEntForfait] = useState(honorairesForfaitsEntreprise[0]!.id);
  const [entWeeks, setEntWeeks] = useState<1 | typeof honorairesDureeInitialeSemaines>(1);
  const [palier, setPalier] = useState(1);
  const [comparution, setComparution] = useState(false);
  const [plea, setPlea] = useState(false);
  const [proces, setProces] = useState(false);
  const [night, setNight] = useState(false);
  const [coaccuse, setCoaccuse] = useState(false);

  const showPenalActes =
    profile === "part" || profile === "penal" || profile === "all";

  useEffect(() => {
    if (profile === "ent") {
      setComparution(false);
      setPlea(false);
      setProces(false);
      setNight(false);
      setCoaccuse(false);
    }
  }, [profile]);

  const total = useMemo(() => {
    let t = 0;
    if (profile === "part") {
      const f = honorairesForfaitsParticulier.find((x) => x.id === partForfait);
      if (f) t += f.amountPerWeek;
    }
    if (profile === "ent") {
      const f = honorairesForfaitsEntreprise.find((x) => x.id === entForfait);
      if (f) t += f.amountPerWeek * entWeeks;
    }
    if (profile === "penal") {
      const p = honorairesMissionPenaleLegacy.paliers.find((x) => x.id === palier);
      if (p) t += p.totalAmount;
    }
    if (showPenalActes) {
      if (comparution) t += honorairesActesCabinet.find((a) => a.id === "comparution")!.amount;
      if (plea) t += honorairesActesCabinet.find((a) => a.id === "plea")!.amount;
      if (proces) t += honorairesActesCabinet.find((a) => a.id === "proces")!.amount;
      if (night) t += 750;
      if (coaccuse && t > 0) t = Math.round(t * 1.25);
    }
    return t;
  }, [
    profile,
    partForfait,
    entForfait,
    entWeeks,
    palier,
    comparution,
    plea,
    proces,
    night,
    coaccuse,
    showPenalActes,
  ]);

  const contactHref = buildHonorairesContactHref({
    profile,
    weekly: profile === "part" || profile === "ent" ? total : undefined,
    mission: profile === "penal" ? total : undefined,
    actes:
      showPenalActes
        ? ([comparution && "comparution", plea && "plea", proces && "proces"].filter(Boolean) as string[])
        : undefined,
    note: `Estimation vitrine ${formatUsd(total)}${profile === "ent" && entWeeks > 1 ? ` · ${entWeeks} sem` : ""}`,
  });

  if (profile === "commis") {
    return null;
  }

  return (
    <div className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive border border-[var(--scorp-border)] p-5">
      <p className="text-xs uppercase tracking-widest text-[var(--scorp-gold)]">Simulateur indicatif</p>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">
        {profile === "ent"
          ? "Choisissez un forfait et la durée de la période facturée."
          : profile === "part"
            ? "Forfait hebdomadaire et suppléments d’actes si besoin."
            : profile === "penal"
              ? "Mission urgente et actes associés."
              : "Cochez les actes pour une estimation à la carte."}
      </p>
      {profile === "part" ? (
        <label className="mt-4 block text-sm">
          Forfait particulier
          <select
            className="scorp-field mt-1 min-h-[44px] w-full"
            value={partForfait}
            onChange={(e) => setPartForfait(e.target.value as typeof partForfait)}
          >
            {honorairesForfaitsParticulier.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label} · {formatUsd(f.amountPerWeek)}/sem
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {profile === "ent" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Forfait entreprise
            <select
              className="scorp-field mt-1 min-h-[44px] w-full"
              value={entForfait}
              onChange={(e) => setEntForfait(e.target.value as typeof entForfait)}
            >
              {honorairesForfaitsEntreprise.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} · {formatUsd(f.amountPerWeek)}/sem
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Durée
            <select
              className="scorp-field mt-1 min-h-[44px] w-full"
              value={entWeeks}
              onChange={(e) => setEntWeeks(Number(e.target.value) as 1 | typeof honorairesDureeInitialeSemaines)}
            >
              <option value={1}>1 semaine</option>
              <option value={honorairesDureeInitialeSemaines}>
                {honorairesDureeInitialeSemaines} semaines, période initiale
              </option>
            </select>
          </label>
        </div>
      ) : null}
      {profile === "penal" ? (
        <label className="mt-4 block text-sm">
          Palier mission ({formatUsd(honorairesSocleGav.amount)} socle inclus)
          <select
            className="scorp-field mt-1 min-h-[44px] w-full"
            value={palier}
            onChange={(e) => setPalier(Number(e.target.value))}
          >
            {honorairesMissionPenaleLegacy.paliers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} · {formatUsd(p.totalAmount)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {showPenalActes ? (
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-[var(--scorp-muted)]">
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={comparution} onChange={(e) => setComparution(e.target.checked)} />
            Comparution
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={plea} onChange={(e) => setPlea(e.target.checked)} />
            Plea
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={proces} onChange={(e) => setProces(e.target.checked)} />
            Procès
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={night} onChange={(e) => setNight(e.target.checked)} />
            Urgence nuit
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={coaccuse} onChange={(e) => setCoaccuse(e.target.checked)} />
            Co-accusés +25 %
          </label>
        </div>
      ) : null}
      <p className="mt-4 font-display text-2xl text-[var(--scorp-gold)]">{formatUsd(total)}</p>
      {profile === "ent" && entWeeks > 1 ? (
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">
          Total sur {entWeeks} semaines (forfait × durée).
        </p>
      ) : null}
      <Link href={contactHref} className="scorp-btn-primary mt-4 inline-flex min-h-[44px] items-center px-4 py-2 text-sm">
        Prendre contact avec cette estimation
      </Link>
    </div>
  );
}