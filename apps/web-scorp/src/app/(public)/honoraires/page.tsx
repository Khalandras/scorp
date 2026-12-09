import type { Metadata } from "next";
import Link from "next/link";
import { HonorairesSectionRail } from "@/components/public/HonorairesSectionRail";
import { HonorairesSimulator } from "@/components/public/HonorairesSimulator";
import { RedactedText } from "@/components/public/RedactedText";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { SectionShell } from "@/components/public/SectionShell";
import { brand } from "@/content/brand";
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

export const metadata: Metadata = {
  title: "Honoraires",
  description: `Forfaits hebdomadaires ${brand.shortName} : particuliers et entreprises, conseil ponctuel et actes judiciaires.`,
  openGraph: {
    title: `Honoraires · ${brand.shortName}`,
    description: "Forfaits hebdomadaires, actes judiciaires et barème commis indicatif à Los Santos.",
  },
};

export default function HonorairesPage() {
  const exempleLegacy = sumHonorairesExample(2, ["comparution", "plea"]);
  const exempleForfait = forfaitExempleAmountPerWeek();

  return (
    <div className="pb-12">
      <HonorairesSectionRail />
      <PublicPageHeader
        kicker="Tarification"
        title="Honoraires indicatifs"
        description="Forfaits par semaine, renouvelables par périodes courtes. Actes judiciaires en supplément si hors forfait."
        hud
        breadcrumb="honoraires"
      />

      <div className="mx-auto mt-8 max-w-6xl px-4">
        <ScrollReveal>
          <MotionFormula />
        </ScrollReveal>
        <div className="mt-6">
          <HonorairesSimulator />
        </div>
      </div>

      <SectionShell
        id="conseil"
        kicker="Sans arrestation"
        title="Conseil juridique"
        index="A"
        hud
        className="pt-8"
      >
        <ul className="grid gap-4 md:grid-cols-3">
          {honorairesConseil.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive border border-[var(--scorp-border)] p-5"
            >
              <p className="font-display text-lg text-white">{row.label}</p>
              <p className="mt-2 text-sm text-[var(--scorp-muted)]">{row.detail}</p>
              <p className="mt-4 font-display text-2xl text-[var(--scorp-gold)]">
                {formatUsd(row.amount)}
              </p>
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell id="particuliers" kicker="Clients" title="Forfaits particuliers" index="B" hud>
        <p className="max-w-2xl text-sm text-[var(--scorp-muted)]">
          Une facture par semaine. Durée initiale {honorairesDureeInitialeSemaines} semaines, renouvelable
          par écrit.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {honorairesForfaitsParticulier.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive border border-[var(--scorp-border)] p-5"
            >
              <p className="font-display text-lg text-white">{row.label}</p>
              <p className="mt-2 text-sm text-[var(--scorp-muted)]">{row.detail}</p>
              <p className="mt-4 font-display text-2xl text-[var(--scorp-gold)]">
                {formatUsd(row.amountPerWeek)}
                <span className="text-base font-normal text-[var(--scorp-muted)]"> / sem</span>
              </p>
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell id="entreprises" kicker="Structures" title="Forfaits entreprises" index="C" hud>
        <p className="max-w-2xl text-sm text-[var(--scorp-muted)]">
          Conseil et accès au portail contrats en entrée de gamme. Accompagnement et partenariat pour
          représentation et montages sensibles.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {honorairesForfaitsEntreprise.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive border border-[color-mix(in_srgb,var(--scorp-gold)_20%,var(--scorp-border))] p-5"
            >
              <p className="font-display text-lg text-white">{row.label}</p>
              <p className="mt-2 text-sm text-[var(--scorp-muted)]">{row.detail}</p>
              <p className="mt-4 font-display text-2xl text-[var(--scorp-gold)]">
                {formatUsd(row.amountPerWeek)}
                <span className="text-base font-normal text-[var(--scorp-muted)]"> / sem</span>
              </p>
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell id="judiciaire" kicker="Audience" title="Actes judiciaires" index="D" hud>
        <p className="max-w-2xl text-sm text-[var(--scorp-muted)]">
          Suppléments lorsque l&apos;acte n&apos;est pas couvert par le forfait hebdomadaire. Montants
          cabinet privé.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {honorairesActesCabinet.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel scorp-card-vitrine scorp-hud-interactive border border-[color-mix(in_srgb,var(--scorp-gold)_25%,var(--scorp-border))] p-5"
            >
              <p className="font-display text-lg text-white">{row.label}</p>
              <p className="mt-2 text-sm text-[var(--scorp-muted)]">{row.detail}</p>
              <p className="mt-4 font-display text-2xl text-[var(--scorp-gold)]">
                +{formatUsd(row.amount)}
              </p>
            </li>
          ))}
        </ul>

        <aside className="scorp-marble-surface mt-10 border border-[var(--scorp-border)] p-6 md:p-8">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--scorp-muted)]">
            Barème indicatif · avocats commis d&apos;office
          </p>
          <p className="mt-3 max-w-3xl text-sm text-[var(--scorp-muted)]">
            {honorairesBaremeCommis.intro}
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            {honorairesBaremeCommis.rows.map((row) => (
              <li
                key={row.id}
                className="rounded border border-[var(--scorp-border)] px-4 py-3 text-sm"
              >
                <p className="text-[var(--scorp-muted)]">{row.label}</p>
                <p className="mt-1 font-display text-lg text-white">{formatUsd(row.amount)}</p>
              </li>
            ))}
          </ul>
        </aside>

        <div className="scorp-hud-panel mt-8 border border-[color-mix(in_srgb,var(--scorp-gold)_20%,transparent)] p-6">
          <p className="font-display text-lg text-white">{honorairesExemple.label}</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">{honorairesExemple.detail}</p>
          <p className="mt-4 font-display text-2xl text-[var(--scorp-gold)]">
            {formatUsd(exempleForfait)}{" "}
            <span className="text-base font-normal text-[var(--scorp-muted)]">/ sem indicatif</span>
          </p>
        </div>
      </SectionShell>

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