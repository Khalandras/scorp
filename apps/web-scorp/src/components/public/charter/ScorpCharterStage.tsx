import Link from "next/link";
import type { CharterPillar } from "@/lib/charter-constellation";

type ScorpCharterStageProps = {
  pillar: CharterPillar;
  variant: "home" | "cabinet";
  visible?: boolean;
};

export function ScorpCharterStage({ pillar, variant, visible = true }: ScorpCharterStageProps) {
  return (
    <div
      className={`scorp-charter-stage scorp-marble-surface${visible ? " scorp-charter-stage--visible" : ""}`}
      role="region"
      aria-labelledby={`scorp-charter-stage-title-${pillar.id}`}
    >
      <p className="font-display text-3xl text-[var(--scorp-gold)]">{pillar.n}</p>
      <h3 id={`scorp-charter-stage-title-${pillar.id}`} className="font-display mt-2 text-2xl text-white">
        {pillar.title}
      </h3>
      <p className="mt-4 text-sm leading-relaxed text-[var(--scorp-muted)] md:text-base">{pillar.text}</p>
      <p className="mt-6">
        {variant === "home" ? (
          <Link href="/cabinet" className="scorp-link scorp-focus-ring text-sm">
            En savoir plus
          </Link>
        ) : (
          <a href="#deontologie" className="scorp-link scorp-focus-ring text-sm">
            Déontologie et confidentialité
          </a>
        )}
      </p>
    </div>
  );
}
