export function CodePageHeading({
  title,
  subtitle,
  titleHidden = false,
}: {
  title?: string;
  subtitle?: string;
  titleHidden?: boolean;
}) {
  if (titleHidden && !subtitle) return null;
  return (
    <header className="portal-code-heading mb-fib-2 min-w-0">
      {!titleHidden && title ? (
        <h2 className="font-display text-xl text-[var(--scorp-gold)] md:text-2xl">{title}</h2>
      ) : null}
      {subtitle ? (
        <p className={`text-sm text-[var(--scorp-muted)] ${titleHidden || !title ? "" : "mt-1"}`}>{subtitle}</p>
      ) : null}
    </header>
  );
}