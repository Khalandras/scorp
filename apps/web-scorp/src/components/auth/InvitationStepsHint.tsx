type Props = { steps: readonly string[] };

export function InvitationStepsHint({ steps }: Props) {
  return (
    <ol className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--scorp-muted)]">
      {steps.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--scorp-border)] text-[10px] text-[var(--scorp-gold)]">
            {i + 1}
          </span>
          <span>{label}</span>
          {i < steps.length - 1 ? (
            <span className="hidden text-[var(--scorp-border)] sm:inline" aria-hidden>
              →
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}