"use client";

import { RedactedText } from "@/components/public/RedactedText";

export function LedgerRedactedNotes({ text, code }: { text: string; code?: string }) {
  return (
    <p className="mt-4 text-sm text-[var(--scorp-muted)]">
      <RedactedText code={code}>{text}</RedactedText>
    </p>
  );
}