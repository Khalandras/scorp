import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { PortalToolIcon, type PortalToolKind } from "./PortalToolIcon";

export function PortalCard({
  href,
  title,
  text,
  tool,
  staggerIndex = 0,
}: {
  href: string;
  title: string;
  text: string;
  tool: PortalToolKind;
  staggerIndex?: number;
}) {
  return (
    <PortalTransitionLink
      href={href}
      prefetch={true}
      className="scorp-card-lift scorp-focus-ring portal-card portal-card--holo flex gap-4 p-6"
      style={{ transitionDelay: staggerIndex ? `${staggerIndex * 60}ms` : undefined }}
    >
      <PortalToolIcon kind={tool} className="mt-0.5" />
      <div>
        <p className="portal-signal-label text-[var(--portal-cyber-accent-dim)]">Outil</p>
        <h2 className="font-display mt-2 text-xl text-white">{title}</h2>
        <p className="mt-2 text-sm text-[var(--scorp-muted)]">{text}</p>
      </div>
    </PortalTransitionLink>
  );
}
