import { PortalLoadingSkeleton } from "@/components/portal/PortalLoadingSkeleton";

export function MatterDetailLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-5" aria-busy aria-label="Chargement du dossier">
      <div className="portal-matter-banner-sticky mb-4 border-b border-[var(--portal-border)] pb-4">
        <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
        <div className="mt-2 h-8 w-2/3 max-w-md animate-pulse rounded bg-white/10" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-7 w-20 animate-pulse rounded bg-white/5" />
        ))}
      </div>
      <PortalLoadingSkeleton />
    </div>
  );
}