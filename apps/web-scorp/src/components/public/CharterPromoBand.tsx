import Link from "next/link";
import { ScorpCharterConstellation } from "@/components/public/charter";
import { facadeCharterBand } from "@/content/facade";

export function CharterPromoBand() {
  return (
    <section id="charte" className="relative border-y border-[var(--scorp-border)] bg-[var(--scorp-bg-elevated)] py-8 md:py-10">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-[var(--scorp-gold)]">
              {facadeCharterBand.kicker}
            </p>
            <div className="scorp-hud-title-wrap mt-3">
              <h2 className="font-display scorp-hud-bracket text-2xl text-white md:text-3xl">
                {facadeCharterBand.title}
              </h2>
            </div>
          </div>
          <Link href="/cabinet" className="scorp-link scorp-link-cta scorp-focus-ring text-sm">
            {facadeCharterBand.linkLabel}
          </Link>
        </div>
        <div className="scorp-charter-band-home aspect-[21/9] min-h-[200px] w-full overflow-hidden rounded-[var(--scorp-radius)] border border-[var(--scorp-border)] bg-[var(--scorp-surface)]">
          <ScorpCharterConstellation variant="home" />
        </div>
      </div>
    </section>
  );
}
