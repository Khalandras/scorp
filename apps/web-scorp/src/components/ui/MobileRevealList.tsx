"use client";

import { useState, type ReactNode } from "react";

const STEP = 10;

/**
 * Liste complète sur bureau ; sur mobile, les éléments apparaissent par paquets.
 * Le masquage est fait en CSS : rendu serveur identique, pas de détection d'écran.
 */
export function MobileRevealList({
  items,
  as: Tag = "div",
  className,
  resetKey = "",
}: {
  items: { key: string; node: ReactNode }[];
  as?: "div" | "ul";
  className?: string;
  /** Change quand les filtres changent : la liste repart au premier paquet. */
  resetKey?: string;
}) {
  const [reveal, setReveal] = useState({ resetKey, limit: STEP });
  const limit = reveal.resetKey === resetKey ? reveal.limit : STEP;
  const remaining = items.length - limit;
  const Item = Tag === "ul" ? "li" : "div";

  return (
    <>
      <Tag className={className}>
        {items.map(({ key, node }, index) => (
          <Item key={key} className={`min-w-0 ${index >= limit ? "max-sm:hidden" : ""}`}>
            {node}
          </Item>
        ))}
      </Tag>
      {remaining > 0 ? (
        // Conteneur dédié : .scorp-btn-ghost impose son display et annulerait sm:hidden.
        <div className="mt-4 sm:hidden">
          <button
            type="button"
            className="scorp-btn-ghost w-full px-4 py-3 text-sm"
            onClick={() => setReveal({ resetKey, limit: limit + STEP })}
          >
            Voir plus ({remaining} restant{remaining > 1 ? "s" : ""})
          </button>
        </div>
      ) : null}
    </>
  );
}
