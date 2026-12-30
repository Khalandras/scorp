import type { ReactNode } from "react";
import Link from "next/link";

const SENTENCE_HINT = /peine|amende|détention|custody|fine|sanction/i;

export function CodeAskSteps({
  query,
  step,
  children,
}: {
  query: string;
  step: 1 | 2 | 3;
  children: ReactNode;
}) {
  const showSentence = query.trim().length > 0 && SENTENCE_HINT.test(query);

  return (
    <div className="portal-code-ask-steps min-w-0 space-y-8">
      <ol className="flex flex-wrap gap-2 text-[10px] uppercase tracking-widest text-[var(--scorp-muted)]">
        <li className={step >= 1 ? "text-[var(--scorp-gold)]" : ""}>1 · Requête</li>
        <li className={step >= 2 ? "text-[var(--scorp-gold)]" : ""}>2 · Synthèse</li>
        <li className={step >= 3 ? "text-[var(--scorp-gold)]" : ""}>3 · Sources</li>
      </ol>
      {showSentence ? (
        <p className="text-xs text-[var(--scorp-muted)]">
          Besoin d&apos;une fourchette de peine ?{" "}
          <Link
            href={`/portal/tools/sentence?q=${encodeURIComponent(query.trim())}`}
            className="scorp-link"
          >
            Calculateur de peine
          </Link>
        </p>
      ) : null}
      {children}
    </div>
  );
}