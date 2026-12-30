export function CodePageHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="portal-code-heading mb-fib-2 min-w-0">
      <h2 className="font-display text-xl text-[var(--scorp-gold)] md:text-2xl">{title}</h2>
      {subtitle ? <p className="mt-1 text-sm text-[var(--scorp-muted)]">{subtitle}</p> : null}
    </header>
  );
}