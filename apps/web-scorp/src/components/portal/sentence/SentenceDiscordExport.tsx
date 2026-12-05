"use client";

import { useState } from "react";
import { buildSentenceDiscordMarkdown } from "@/lib/legal/seven-sentence/discord-export";
import type { SentenceComputeResult } from "@/lib/legal/seven-sentence/types";

export function SentenceDiscordExport({ result }: { result: SentenceComputeResult | null }) {
  const [copied, setCopied] = useState(false);
  if (!result) return null;

  const copy = async () => {
    const md = buildSentenceDiscordMarkdown(result);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="rounded border border-white/15 px-3 py-1.5 text-xs hover:border-[var(--scorp-gold)]"
        onClick={() => void copy()}
      >
        Copier Discord
      </button>
      {copied ? <span className="text-xs text-green-400">Copié</span> : null}
    </div>
  );
}