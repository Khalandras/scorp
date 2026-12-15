"use client";

import Link from "next/link";
import { useState } from "react";
import { HonorairesSectionRail } from "@/components/public/HonorairesSectionRail";
import { HonorairesSimulator } from "@/components/public/HonorairesSimulator";
import { VitrineProfileFilter } from "@/components/motion/VitrineMotionPrimitives";
import {
  HONORAIRES_PAGE_PROFILES,
  honorairesSectionVisible,
  type HonorairesPageProfile,
} from "@/lib/honoraires/honoraires-profile-filter";
import { RedactedText } from "@/components/public/RedactedText";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { SectionShell } from "@/components/public/SectionShell";
import {
  formatUsd,
  forfaitExempleAmountPerWeek,
  honorairesActesCabinet,
  honorairesBaremeCommis,
  honorairesConseil,
  honorairesDisclaimers,
  honorairesDureeInitialeSemaines,
  honorairesExemple,
  honorairesForfaitsEntreprise,
  honorairesForfaitsParticulier,
  honorairesMissionPenaleLegacy,
  honorairesOptions,
  honorairesRedactedClause,
  sumHonorairesExample,
} from "@/content/honoraires";

export function HonorairesPageClient() {
  const [profile, setProfile] = useState<HonorairesPageProfile>("all");
  const exempleLegacy = sumHonorairesExample(2, ["comparution", "plea"]);
  const exempleForfait = forfaitExempleAmountPerWeek();

  return (
    <div className="pb-12">
      <HonorairesSectionRail profile={profile} />
      <PublicPageHeader
        kicker="Tarification"
        title="Honoraires indicatifs"
        description="Forfaits par semaine, renouvelables par périodes courtes. Actes judiciaires en supplément si hors forfait."
        hud
        breadcrumb="honoraires"
      />

      <div className="mx-auto mt-8 max-w-6xl px-4">
        <VitrineProfileFilter
          value={profile}
          onChange={(v) => setProfile(v as HonorairesPageProfile)}
          options={HONORAIRES_PAGE_PROFILES}
        />
        <ScrollReveal>
          <MotionFormula />
        </ScrollReveal>
        <div className="mt-6">
          <HonorairesSimulator
            pageProfile={profile}
            onPageProfileChange={(v) => setProfile(v as HonorairesPageProfile)}
          />
        </div>
      </div>

      {honorairesSectionVisible("A", profile) ? (
      <SectionShell
        id="conseil"
        kicker="Sans arrestation"
        title="Conseil juridique"
        index="A"
        hud
        className="pt-4"
      >
        <ul className="grid gap-4 md:grid-cols-3">
          {honorairesConseil.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive flex h-full flex-col border border-[var(--scorp-border)] p-5"
            >
              <p className="font-display text-lg text-white">{row.label}</p>
              <p className="mt-2 text-sm text-[var(--scorp-muted)]">{row.detail}</p>
              <p className="mt-auto pt-4 font-display text-2xl text-[var(--scorp-gold)]">
                {formatUsd(row.amount)}
              </p>
            </li>
          ))}
        </ul>
      </SectionShell>
      ) : null}

      {honorairesSectionVisible("B", profile) ? (
      <SectionShell id="particuliers" kicker="Clients" title="Forfaits particuliers" index="B" hud>
        <p className="max-w-2xl text-sm text-[var(--scorp-muted)]">
          Une facture par semaine. Durée initiale {honorairesDureeInitialeSemaines} semaines, renouvelable
          par écrit.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {honorairesForfaitsParticulier.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive flex h-full flex-col border border-[var(--scorp-border)] p-5"
            >
              <p className="font-display text-lg text-white">{row.label}</p>
              <p className="mt-2 text-sm text-[var(--scorp-muted)]">{row.detail}</p>
              <p className="mt-auto pt-4 font-display text-2xl text-[var(--scorp-gold)]">
                {formatUsd(row.amountPerWeek)}
                <span className="text-base font-normal text-[var(--scorp-muted)]"> / sem</span>
              </p>
            </li>
          ))}
        </ul>
      </SectionShell>
      ) : null}

      {honorairesSectionVisible("C", profile) ? (
      <SectionShell id="entreprises" kicker="Structures" title="Forfaits entreprises" index="C" hud>
        <p className="max-w-2xl text-sm text-[var(--scorp-muted)]">
          Conseil et accès au portail contrats en entrée de gamme. Accompagnement et partenariat pour
          représentation et montages sensibles.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {honorairesForfaitsEntreprise.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive flex h-full flex-col border border-[color-mix(in_srgb,var(--scorp-gold)_20%,var(--scorp-border))] p-5"
            >
              <p className="font-display text-lg text-white">{row.label}</p>
              <p className="mt-2 text-sm text-[var(--scorp-muted)]">{row.detail}</p>
              <p className="mt-auto pt-4 font-display text-2xl text-[var(--scorp-gold)]">
                {formatUsd(row.amountPerWeek)}
                <span className="text-base font-normal text-[var(--scorp-muted)]"> / sem</span>
              </p>
            </li>
          ))}
        </ul>
      </SectionShell>
      ) : null}

      {honorairesSectionVisible("D", profile) ? (
      <SectionShell id="judiciaire" kicker="Audience" title="Actes judiciaires" index="D" hud>
        <p className="max-w-2xl text-sm text-[var(--scorp-muted)]">
          Suppléments lorsque l&apos;acte n&apos;est pas couvert par le forfait hebdomadaire. Montants
          cabinet privé.
        </p>
        <div className="mt-6 overflow-x-auto">
          <table className="scorp-honoraires-table w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr>
                <th className="py-2">Acte</th>
                <th className="py-2">Détail</th>
                <th className="py-2 text-right">Supplément</th>
              </tr>
            </thead>
            <tbody>
              {honorairesActesCabinet.map((row) => (
                <tr key={row.id}>
                  <td className="py-2 font-display text-white">{row.label}</td>
                  <td className="py-2 text-[var(--scorp-muted)]">{row.detail}</td>
                  <td className="py-2 text-right font-display text-[var(--scorp-gold)]">
                    +{formatUsd(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="scorp-marble-surface mt-8 border border-[var(--scorp-border)] p-5 md:p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--scorp-muted)]">
            Barème indicatif · avocats commis d&apos;office
          </p>
          <p className="mt-2 max-w-3xl text-sm text-[var(--scorp-muted)]">{honorairesBaremeCommis.intro}</p>
          <table className="scorp-honoraires-table mt-4 w-full text-sm">
            <tbody>
              {honorairesBaremeCommis.rows.map((row) => (
                <tr key={row.id}>
                  <td className="py-1.5 text-[var(--scorp-muted)]">{row.label}</td>
                  <td className="py-1.5 text-right font-display text-white">{formatUsd(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </aside>

        {profile !== "commis" ? (
        <div className="scorp-hud-panel mt-6 border border-[color-mix(in_srgb,var(--scorp-gold)_20%,transparent)] p-5">
          <p className="font-display text-lg text-white">{honorairesExemple.label}</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">{honorairesExemple.detail}</p>
          <p className="mt-3 font-display text-2xl text-[var(--scorp-gold)]">
            {formatUsd(exempleForfait)}{" "}
            <span className="text-base font-normal text-[var(--scorp-muted)]">/ sem indicatif</span>
          </p>
        </div>
        ) : null}
      </SectionShell>
      ) : null}

      {honorairesSectionVisible("E", profile) ? (
      <SectionShell
        id="mission-ponctuelle"
        kicker="Hors abonnement"
        title="Mission pénale à la carte"
        index="E"
        hud
        scanOnEnter
      >
        <p className="max-w-2xl text-[var(--scorp-muted)]">
          {honorairesMissionPenaleLegacy.socle.label} : {honorairesMissionPenaleLegacy.socle.detail}
        </p>
        <p className="mt-2 font-display text-xl text-[var(--scorp-gold)]">
          Socle {formatUsd(honorairesMissionPenaleLegacy.socle.amount)} + palier
        </p>
        <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {honorairesMissionPenaleLegacy.paliers.map((tier) => (
            <article
              key={tier.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive flex flex-col gap-3 border border-[var(--scorp-border)] p-5 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <p className="font-display text-lg text-white">{tier.label}</p>
                <p className="mt-1 text-sm text-[var(--scorp-muted)]">{tier.examples}</p>
              </div>
              <div className="text-sm md:text-right">
                <p>
                  Palier <span className="text-[var(--scorp-gold)]">{formatUsd(tier.palierAmount)}</span>
                </p>
                <p className="mt-1 font-display text-xl text-white">
                  Total mission {formatUsd(tier.totalAmount)}
                </p>
                <p className="mt-1 text-xs text-[var(--scorp-muted)]">hors actes judiciaires</p>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 text-sm text-[var(--scorp-muted)]">
          Exemple palier 2 avec comparution et plea (ponctuel) : {formatUsd(exempleLegacy)} indicatif.
        </p>
      </SectionShell>
      ) : null}

      {honorairesSectionVisible("F", profile) ? (
      <SectionShell id="options" kicker="Limites" title="Options et hors forfait" index="F" hud>
        <ul className="list-inside list-disc space-y-2 text-sm text-[var(--scorp-muted)]">
          {honorairesOptions.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="mt-6 text-xs text-[var(--scorp-muted)]">
          <RedactedText code="TARIF-NOMINEL">{honorairesRedactedClause}</RedactedText>
        </p>
        {honorairesDisclaimers.map((d) => (
          <p key={d} className="mt-6 text-xs text-[var(--scorp-muted)]">
            {d}
          </p>
        ))}
        <Link href="/contact" className="scorp-btn-primary scorp-focus-ring mt-8 inline-flex">
          Nous contacter
        </Link>
      </SectionShell>
      ) : null}
    </div>
  );
}

function MotionFormula() {
  return (
    <div className="scorp-marble-surface scorp-hud-panel flex flex-col items-center gap-4 border border-[var(--scorp-border)] px-6 py-8 text-center">
      <div className="flex flex-wrap items-center justify-center gap-3 md:gap-6">
        <FormulaBlock label="Forfait" sub="particulier ou entreprise" />
        <span className="text-2xl text-[var(--scorp-gold)]" aria-hidden>
          /
        </span>
        <FormulaBlock label="Semaine" sub="facturation récurrente" highlight />
        <span className="text-2xl text-[var(--scorp-gold)]" aria-hidden>
          +
        </span>
        <FormulaBlock label="Actes" sub="si hors forfait" />
      </div>
      <p className="max-w-xl text-xs text-[var(--scorp-muted)]">
        Durée initiale {honorairesDureeInitialeSemaines} semaines. Comparution, plea et procès selon section
        actes judiciaires.
      </p>
    </div>
  );
}

function FormulaBlock({
  label,
  sub,
  highlight = false,
}: {
  label: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`min-w-[7rem] rounded border px-4 py-3 ${
        highlight
          ? "border-[color-mix(in_srgb,var(--scorp-gold)_40%,transparent)] bg-[color-mix(in_srgb,var(--scorp-gold)_8%,transparent)]"
          : "border-[var(--scorp-border)]"
      }`}
    >
      <p className="font-display text-lg text-white">{label}</p>
      <p className="mt-1 text-xs text-[var(--scorp-muted)]">{sub}</p>
    </div>
  );
}