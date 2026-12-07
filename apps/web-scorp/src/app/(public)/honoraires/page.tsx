import type { Metadata } from "next";
import Link from "next/link";
import { RedactedText } from "@/components/public/RedactedText";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { SectionShell } from "@/components/public/SectionShell";
import { brand } from "@/content/brand";
import {
  formatUsd,
  honorairesActesCabinet,
  honorairesBaremeCommis,
  honorairesConseil,
  honorairesDisclaimers,
  honorairesRedactedClause,
  honorairesExemple,
  honorairesOptions,
  honorairesPaliers,
  honorairesSocleGav,
  sumHonorairesExample,
} from "@/content/honoraires";

export const metadata: Metadata = {
  title: "Honoraires",
  description: `Forfaits indicatifs ${brand.shortName} : conseil, garde à vue, paliers et suppléments judiciaires (comparution, plea, procès).`,
  openGraph: {
    title: `Honoraires · ${brand.shortName}`,
    description: "Socle, paliers et actes judiciaires. Grille indicative à Los Santos.",
  },
};

export default function HonorairesPage() {
  const exempleTotal = sumHonorairesExample(
    honorairesExemple.palierId,
    honorairesExemple.acteIds,
  );

  return (
    <div className="pb-16">
      <PublicPageHeader
        kicker="Tarification"
        title="Honoraires indicatifs"
        description="Une base, un palier selon la gravité. Suppléments distincts pour comparution, plea et procès."
        hud
        breadcrumb="honoraires"
      />

      <div className="mx-auto mt-10 max-w-6xl px-4">
        <ScrollReveal>
          <MotionFormula />
        </ScrollReveal>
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
              className="scorp-marble-surface scorp-hud-panel border border-[var(--scorp-border)] p-6"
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

      <SectionShell id="gav" kicker="Arrestation" title="Socle + paliers" index="B" hud scanOnEnter>
        <p className="max-w-2xl text-[var(--scorp-muted)]">
          {honorairesSocleGav.label} : {honorairesSocleGav.detail}
        </p>
        <p className="mt-2 font-display text-xl text-[var(--scorp-gold)]">
          Socle {formatUsd(honorairesSocleGav.amount)} + palier ci-dessous
        </p>

        <div className="mt-8 grid gap-4">
          {honorairesPaliers.map((tier) => (
            <article
              key={tier.id}
              className="scorp-marble-surface scorp-hud-panel flex flex-col gap-3 border border-[var(--scorp-border)] p-6 md:flex-row md:items-center md:justify-between"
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
      </SectionShell>

      <SectionShell id="judiciaire" kicker="Audience" title="Actes judiciaires" index="C" hud>
        <p className="max-w-2xl text-sm text-[var(--scorp-muted)]">
          Suppléments en sus du forfait mission lorsque l&apos;acte a lieu. Montants cabinet privé.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {honorairesActesCabinet.map((row) => (
            <li
              key={row.id}
              className="scorp-marble-surface scorp-hud-panel border border-[color-mix(in_srgb,var(--scorp-gold)_25%,var(--scorp-border))] p-6"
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
            {formatUsd(exempleTotal)}{" "}
            <span className="text-base font-normal text-[var(--scorp-muted)]">indicatif, hors débours</span>
          </p>
        </div>
      </SectionShell>

      <SectionShell id="options" kicker="Limites" title="Options et hors forfait" index="D" hud>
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
        <FormulaBlock label="Base" sub="Conseil ou socle GAV" />
        <span className="text-2xl text-[var(--scorp-gold)]" aria-hidden>
          +
        </span>
        <FormulaBlock label="Palier" sub="1 à 4 selon gravité" />
        <span className="text-2xl text-[var(--scorp-gold)]" aria-hidden>
          =
        </span>
        <FormulaBlock label="Mission" sub="jusqu'à comparution ou accord" highlight />
      </div>
      <p className="max-w-xl text-xs text-[var(--scorp-muted)]">
        Comparution, plea et procès s&apos;ajoutent lorsque l&apos;acte a lieu (tarifs cabinet section C).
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