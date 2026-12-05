"use client";

import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";
import { facadeIntro, facadeTickerLines } from "@/content/facade";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function VitrineStatusTicker() {
  const reduce = useReducedMotion();
  const { phase } = useVitrineIntro();
  const lines = [...facadeTickerLines, ...facadeTickerLines];

  if (phase === "sync" || phase === "handshake") {
    return (
      <div className="scorp-status-ticker px-4 py-1 text-center" aria-hidden>
        <span className="scorp-status-ticker__item scorp-intro-ticker-sync">{facadeIntro.syncTicker}</span>
      </div>
    );
  }

  if (reduce) {
    return (
      <div className="scorp-status-ticker px-4 py-1 text-center" aria-hidden>
        <span className="scorp-status-ticker__item">{facadeTickerLines[0]}</span>
      </div>
    );
  }

  return (
    <div className="scorp-status-ticker" aria-hidden>
      <div className="scorp-status-ticker__track px-4">
        {lines.map((line, i) => (
          <span key={`${line}-${i}`} className="scorp-status-ticker__item">
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}
