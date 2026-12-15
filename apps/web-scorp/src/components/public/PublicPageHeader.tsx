import { HudMetaLine } from "@/components/public/HudMetaLine";
import { PublicBreadcrumb } from "@/components/public/PublicBreadcrumb";
import { TextScrambleText } from "@/components/public/TextScrambleText";
import { type FacadeHudBreadcrumbKey, facadeHudSystem } from "@/content/facade";

type PublicPageHeaderProps = {
  kicker: string;
  title: string;
  description?: string;
  className?: string;
  hud?: boolean;
  breadcrumb?: FacadeHudBreadcrumbKey;
  hudSector?: string;
};

export function PublicPageHeader({
  kicker,
  title,
  description,
  className = "",
  hud = false,
  breadcrumb,
  hudSector,
}: PublicPageHeaderProps) {
  return (
    <header
      className={`border-b border-[var(--scorp-border)] pb-4 pt-6 md:pb-5 md:pt-8 ${className}`}
    >
      <div className="mx-auto max-w-6xl px-4">
        {breadcrumb ? <PublicBreadcrumb current={breadcrumb} className="mb-4" /> : null}
        {hud ? (
          <HudMetaLine
            sector={hudSector ?? facadeHudSystem.sectorPublic}
            className={breadcrumb ? "mt-2" : "mb-3"}
          />
        ) : null}
        <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.25em] text-[var(--scorp-gold)]">
          <span className="h-px w-6 bg-[var(--scorp-gold)] opacity-40" />
          {kicker}
        </p>
        {hud ? (
          <div className="scorp-hud-title-wrap mt-4">
            <h1 className="font-display scorp-hud-bracket text-[clamp(2rem,5vw,3.25rem)] font-medium leading-tight text-white">
              <TextScrambleText text={title} />
            </h1>
          </div>
        ) : (
          <h1 className="font-display mt-4 text-[clamp(2rem,5vw,3.25rem)] font-medium leading-tight text-white">
            {title}
          </h1>
        )}
        {description ? (
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--scorp-muted)] md:mt-4 md:text-lg">
            {description}
          </p>
        ) : null}
      </div>
    </header>
  );
}
