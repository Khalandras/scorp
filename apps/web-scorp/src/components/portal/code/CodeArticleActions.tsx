"use client";

import { useState } from "react";
import { addToCodeQualBasket, formatQualCitation, type CodeQualItem } from "@/components/portal/code/code-qualification-storage";

export function CodeArticleActions({
  item,
}: {
  item: CodeQualItem;
}) {
  const [copied, setCopied] = useState(false);
  const [added, setAdded] = useState(false);

  async function copyCitation() {
    const text = formatQualCitation(item);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  function addBasket() {
    addToCodeQualBasket(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <div className="portal-code-article-actions flex flex-wrap gap-2">
      <button type="button" className="scorp-btn-ghost px-3 py-1.5 text-xs" onClick={() => void copyCitation()}>
        {copied ? "Copié" : "Copier la citation"}
      </button>
      <button type="button" className="scorp-btn-ghost px-3 py-1.5 text-xs" onClick={addBasket}>
        {added ? "Ajouté au panier" : "Ajouter au panier"}
      </button>
    </div>
  );
}