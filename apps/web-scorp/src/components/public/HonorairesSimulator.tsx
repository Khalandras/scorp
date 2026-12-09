"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  honorairesActesCabinet,
  honorairesForfaitsEntreprise,
  honorairesForfaitsParticulier,
  honorairesMissionPenaleLegacy,
  honorairesSocleGav,
  formatUsd,
} from "@/content/honoraires";
import { buildHonorairesContactHref } from "@/lib/honoraires/contact-preset";
import { VitrineProfileFilter } from "@/components/motion/VitrineMotionPrimitives";

const PROFILES = [
  { id: "all", label: "Tout" },
  { id: "part", label: "Particuliers" },
  { id: "ent", label: "Entreprises" },
  { id: "penal", label: "Urgence pénale" },
];

export function HonorairesSimulator({
  pageProfile,
  onPageProfileChange,
}: {
  pageProfile?: string;
  onPageProfileChange?: (p: string) => void;
} = {}) {
  const [profile, setProfile] = useState(pageProfile ?? "all");
  useEffect(() => {
    if (pageProfile) setProfile(pageProfile);
  }, [pageProfile]);
  const [partForfait, setPartForfait] = useState(honorairesForfaitsParticulier[0]!.id);
  const [entForfait, setEntForfait] = useState(honorairesForfaitsEntreprise[0]!.id);
  const [palier, setPalier] = useState(1);
  const [comparution, setComparution] = useState(false);
  const [plea, setPlea] = useState(false);
  const [proces, setProces] = useState(false);
  const [night, setNight] = useState(false);
  const [coaccuse, setCoaccuse] = useState(false);

  const total = useMemo(() => {
    let t = 0;
    if (profile === "part" || profile === "all") {
      const f = honorairesForfaitsParticulier.find((x) => x.id === partForfait);
      if (f && profile === "part") t += f.amountPerWeek;
    }
    if (profile === "ent") {
      const f = honorairesForfaitsEntreprise.find((x) => x.id === entForfait);
      if (f) t += f.amountPerWeek;
    }
    if (profile === "penal" || profile === "all") {
      const p = honorairesMissionPenaleLegacy.paliers.find((x) => x.id === palier);
      if (p && profile === "penal") t += p.totalAmount;
    }
    if (comparution) t += honorairesActesCabinet.find((a) => a.id === "comparution")!.amount;
    if (plea) t += honorairesActesCabinet.find((a) => a.id === "plea")!.amount;
    if (proces) t += honorairesActesCabinet.find((a) => a.id === "proces")!.amount;
    if (night) t += 750;
    if (coaccuse && t > 0) t = Math.round(t * 1.25);
    return t;
  }, [profile, partForfait, entForfait, palier, comparution, plea, proces, night, coaccuse]);

  const contactHref = buildHonorairesContactHref({
    profile,
    weekly: profile === "part" || profile === "ent" ? total : undefined,
    mission: profile === "penal" ? total : undefined,
    actes: [comparution && "comparution", plea && "plea", proces && "proces"].filter(Boolean) as string[],
    note: `Estimation vitrine ${formatUsd(total)}`,
  });

  return (
    <div className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive border border-[var(--scorp-border)] p-5">
      <p className="text-xs uppercase tracking-widest text-[var(--scorp-gold)]">Simulateur indicatif</p>
      <div className="mt-3">
        <VitrineProfileFilter
          value={profile}
          onChange={(v) => {
            setProfile(v);
            onPageProfileChange?.(v);
          }}
          options={PROFILES}
        />
      </div>
      {profile === "part" ? (
        <label className="mt-3 block text-sm">
          Forfait particulier
          <select
            className="mt-1 w-full"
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
        <label className="mt-3 block text-sm">
          Forfait entreprise
          <select
            className="mt-1 w-full"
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
      ) : null}
      {profile === "penal" ? (
        <label className="mt-3 block text-sm">
          Palier mission ({formatUsd(honorairesSocleGav.amount)} socle inclus)
          <select
            className="mt-1 w-full"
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
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-[var(--scorp-muted)]">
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
      <p className="mt-4 font-display text-2xl text-[var(--scorp-gold)]">{formatUsd(total)}</p>
      <Link href={contactHref} className="scorp-btn-primary mt-4 inline-block px-4 py-2 text-sm">
        Prendre contact avec cette estimation
      </Link>
    </div>
  );
}