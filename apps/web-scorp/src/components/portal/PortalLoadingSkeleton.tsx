export function PortalLoadingSkeleton() {
  return (
    <div className="portal-loading-skeleton animate-pulse space-y-4 p-2" aria-busy aria-label="Chargement">
      <div className="h-3 w-24 rounded bg-white/10" />
      <div className="h-10 w-2/3 max-w-md rounded bg-white/10" />
      <div className="portal-card mt-6 space-y-3 p-6">
        <div className="h-4 w-full rounded bg-white/5" />
        <div className="h-4 w-5/6 rounded bg-white/5" />
        <div className="h-24 rounded bg-white/5" />
      </div>
    </div>
  );
}