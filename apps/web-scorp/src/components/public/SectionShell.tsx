import type { ReactNode } from "react";
import { HudScrollReveal } from "@/components/public/HudScrollReveal";
import { TextScrambleText } from "@/components/public/TextScrambleText";

export function SectionShell({
  id,
  kicker,
  title,
  children,
  className = "",
  index,
  contentVisibility = false,
  hud = false,
  scanOnEnter = false,
  staggerIndex = 0,
}: {
  id?: string;
  kicker?: string;
  title: string;
  children: ReactNode;
  className?: string;
  index?: string;
  contentVisibility?: boolean;
  hud?: boolean;
  scanOnEnter?: boolean;
  staggerIndex?: number;
}) {
  const body = scanOnEnter ? (
    <HudScrollReveal scan staggerIndex={staggerIndex}>
      {children}
    </HudScrollReveal>
  ) : (
    children
  );
  return (
    <section
      id={id}
      className={`py-10 md:py-14 ${contentVisibility ? "scorp-section-cv" : ""} ${className}`}
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex gap-6">
          {index && !hud ? (
            <p
              className="font-display hidden shrink-0 text-4xl text-[var(--scorp-gold)] opacity-40 lg:block"
              aria-hidden
            >
              {index}
            </p>
          ) : null}
          <div className="relative min-w-0 flex-1">
            {index && hud ? (
              <p className="scorp-hud-section-index" aria-hidden>
                {index}
              </p>
            ) : null}
            {kicker ? (
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-[var(--scorp-gold)]">{kicker}</p>
            ) : null}
            {hud ? (
              <div className="scorp-hud-title-wrap mt-3 pr-[min(38vw,6rem)] sm:pr-[min(32vw,7rem)]">
                <h2 className="font-display scorp-hud-bracket text-[clamp(1.75rem,4vw,2.5rem)] font-medium text-white">
                  <TextScrambleText text={title} />
                </h2>
              </div>
            ) : (
              <h2 className="font-display mt-3 text-[clamp(1.75rem,4vw,2.5rem)] font-medium text-white">{title}</h2>
            )}
            <div className="mt-6 min-w-0 md:mt-8">{body}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
