import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { PortalToolIcon, type PortalToolKind } from "./PortalToolIcon";

export function PortalCard({
  href,
  title,
  text,
  tool,
  staggerIndex = 0,
  density = "default",
}: {
  href: string;
  title: string;
  text: string;
  tool: PortalToolKind;
  staggerIndex?: number;
  density?: "default" | "compact";
}) {
  const compact = density === "compact";

  return (
    <PortalTransitionLink
      href={href}
      prefetch={true}
      className={`scorp-card-lift scorp-focus-ring portal-card portal-card--holo flex ${
        compact ? "gap-3 p-3" : "gap-4 p-4"
      }`}
      style={{ transitionDelay: staggerIndex ? `${staggerIndex * 60}ms` : undefined }}
    >
      <PortalToolIcon kind={tool} className={compact ? "mt-0.5 h-6 w-6" : "mt-0.5"} />
      <div className="min-w-0">
        <p className={compact ? "sr-only" : "portal-signal-label text-[var(--portal-cyber-accent-dim)]"}>
          Outil
        </p>
        <h2 className={`font-display text-white ${compact ? "mt-0 text-lg leading-snug" : "mt-2 text-xl"}`}>
          {title}
        </h2>
        <p
          className={`text-[var(--scorp-muted)] ${compact ? "mt-1 line-clamp-2 text-xs leading-snug" : "mt-2 text-sm"}`}
        >
          {text}
        </p>
      </div>
    </PortalTransitionLink>
  );
}