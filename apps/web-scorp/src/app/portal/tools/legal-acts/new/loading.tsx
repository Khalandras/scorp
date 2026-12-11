export default function NewLegalActLoading() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sm text-[var(--scorp-muted)]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--scorp-gold)] border-t-transparent" />
      <p>Création de l&apos;acte…</p>
    </div>
  );
}