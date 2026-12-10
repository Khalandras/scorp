"use client";

import { useCallback, useEffect, useState } from "react";
import { JpegLightboxModal } from "@/components/portal/JpegLightboxModal";

type Item = { id: string; title: string; jpegUrl: string | null; kind: string };

export function VaultDrawer({
  parentType,
  parentId,
}: {
  parentType: "CLIENT_RECORD" | "ORG";
  parentId: string;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/portal/vault?parentType=${encodeURIComponent(parentType)}&id=${encodeURIComponent(parentId)}`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as { items: Item[] };
    setItems(data.items ?? []);
  }, [parentType, parentId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="portal-card p-4">
      <h2 className="text-sm font-medium text-[var(--scorp-gold)]">Coffre documentaire</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {items.length === 0 ? (
          <li className="text-[var(--scorp-muted)]">Aucun document indexé.</li>
        ) : (
          items.map((it) => (
            <li key={it.id} className="flex items-center justify-between gap-2">
              <span className="text-white">{it.title}</span>
              {it.jpegUrl ? (
                <button
                  type="button"
                  className="text-xs text-[var(--scorp-gold)]"
                  onClick={() => setLightbox(it.jpegUrl)}
                >
                  Ouvrir JPEG
                </button>
              ) : null}
            </li>
          ))
        )}
      </ul>
      <JpegLightboxModal
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        pages={lightbox ? [{ src: lightbox, label: "Document" }] : []}
      />
    </section>
  );
}