import Link from "next/link";
import { scorpDb } from "@khalandras/db-scorp";
import { facadeHero, facadeLabels } from "@/content/facade";
import { HeroVisual } from "@/components/public/HeroVisual";
import { HeroReadoutPanel } from "@/components/public/HeroReadoutPanel";

async function quoteAuthorPortrait(): Promise<string | null> {
  const author = await scorpDb.user.findFirst({
    where: {
      showOnVitrine: true,
      profile: {
        is: {
          AND: [
            { displayName: { contains: "zachary", mode: "insensitive" } },
            { displayName: { contains: "sinclair", mode: "insensitive" } },
          ],
        },
      },
    },
    select: { profile: { select: { avatarUrl: true } } },
  });
  return author?.profile?.avatarUrl ?? null;
}

export async function HeroSection() {
  const portraitUrl = await quoteAuthorPortrait();
  return (
    <section
      id="scorp-hero"
      className="scorp-hero-perspective scorp-scan-once-hero relative overflow-hidden border-b border-[var(--scorp-border)] scorp-rule-double py-5 md:py-7"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-5 px-4 lg:grid-cols-2">
        <div>
          <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.3em] text-[var(--scorp-gold)]">
            <span className="h-px w-8 bg-[var(--scorp-gold)] opacity-50" />
            {facadeHero.kicker}
          </p>
          <h1 className="font-display mt-6 text-[clamp(3rem,8vw,5.25rem)] font-medium leading-none text-white">
            {facadeHero.name}
          </h1>
          <p className="mt-3 text-lg italic text-[var(--scorp-gold-dim)] md:text-xl">{facadeHero.subtitle}</p>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--scorp-muted)] md:text-lg">{facadeHero.lead}</p>
          <p className="mt-4 text-sm italic text-[var(--scorp-muted)]">{facadeHero.subRosa}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/contact" className="scorp-btn-primary">
              Nous joindre
            </Link>
            <Link href="/login" className="scorp-btn-ghost">
              {facadeLabels.accessCta}
            </Link>
            <Link href="/expertises" className="scorp-btn-ghost">
              Nos expertises
            </Link>
          </div>
        </div>
        <HeroVisual />
      </div>
      <HeroReadoutPanel className="scorp-hero-readout-dock mx-auto mt-4 max-w-[14rem] px-4 md:hidden" />
      <ul className="relative mx-auto mt-6 grid max-w-6xl grid-cols-3 gap-2 px-4 sm:gap-4">
        {facadeHero.poles.map((pole) => (
          <li key={pole.title}>
            <Link
              href="/expertises"
              className="scorp-hud-panel scorp-hud-interactive scorp-focus-ring block h-full px-3 py-3 sm:px-5 sm:py-4"
            >
              <span className="font-display block text-lg text-white sm:text-2xl">{pole.title}</span>
              <span className="mt-1 block text-xs text-[var(--scorp-muted)] sm:text-sm">{pole.text}</span>
            </Link>
          </li>
        ))}
      </ul>
      <blockquote className="scorp-quote-stele scorp-quote-stele-readout relative mx-auto mt-6 flex max-w-6xl items-center gap-4 px-6 text-lg md:gap-6 italic leading-relaxed text-[var(--scorp-muted)] md:px-4 md:pl-8 md:text-xl">
        {portraitUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portraitUrl}
            alt=""
            className="h-16 w-16 shrink-0 rounded-full border border-[var(--scorp-gold)] object-cover md:h-24 md:w-24"
          />
        ) : null}
        <div>
          « {facadeHero.quote} »
          <footer className="mt-4 font-sans text-sm not-italic text-[var(--scorp-gold)]">{facadeHero.quoteAuthor}</footer>
        </div>
      </blockquote>
    </section>
  );
}