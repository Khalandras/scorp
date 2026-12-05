import { facadeStats } from "@/content/facade";

export function StatsStrip() {
  return (
    <ul className="grid gap-6 border-y border-[var(--scorp-border)] py-10 scorp-rule-double sm:grid-cols-3">
      {facadeStats.map((s) => (
        <li key={s.label} className="text-center sm:text-left">
          <p className="font-display text-4xl text-[var(--scorp-gold)] md:text-5xl">{s.value}</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">{s.label}</p>
        </li>
      ))}
    </ul>
  );
}
