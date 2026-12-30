export function InlineStatus({
  tone = "muted",
  children,
}: {
  tone?: "muted" | "warn" | "ok";
  children: React.ReactNode;
}) {
  const toneClass =
    tone === "warn"
      ? "text-amber-100 border-amber-900/50 bg-amber-950/30"
      : tone === "ok"
        ? "text-emerald-100 border-emerald-900/40 bg-emerald-950/25"
        : "text-[var(--scorp-muted)] border-[var(--portal-border)] bg-[color-mix(in_srgb,var(--portal-surface)_90%,transparent)]";
  return (
    <p className={`rounded border px-3 py-2 text-xs ${toneClass}`} role="status">
      {children}
    </p>
  );
}