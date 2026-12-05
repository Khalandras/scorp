import { facadeHudSystem } from "@/content/facade";

type HudMetaLineProps = {
  siteRef?: string;
  sector?: string;
  className?: string;
};

export function HudMetaLine({
  siteRef = facadeHudSystem.siteRef,
  sector = facadeHudSystem.sectorPublic,
  className = "",
}: HudMetaLineProps) {
  return (
    <p className={`scorp-hud-meta ${className}`} aria-hidden>
      {siteRef} · {sector}
    </p>
  );
}
