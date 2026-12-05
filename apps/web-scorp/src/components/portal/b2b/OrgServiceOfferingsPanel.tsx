"use client";

import { useEffect, useState } from "react";

type Offering = { id: string; label: string; unitPrice: number; unit: string; active: boolean };

export function OrgServiceOfferingsPanel({
  organizationId,
  onPick,
}: {
  organizationId: string;
  onPick: (o: Offering) => void;
}) {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [label, setLabel] = useState("");
  const [unitPrice, setUnitPrice] = useState("");

  async function load() {
    const res = await fetch(`/api/portal/b2b/org-service-offerings?organizationId=${encodeURIComponent(organizationId)}`);
    if (!res.ok) return;
    const data = await res.json();
    setOfferings((data.offerings as Offering[]).filter((o) => o.active));
  }

  useEffect(() => {
    void load();
  }, [organizationId]);

  async function createOffering() {
    const price = Number(unitPrice);
    if (!label.trim() || !Number.isFinite(price)) return;
    await fetch("/api/portal/b2b/org-service-offerings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId, label: label.trim(), unitPrice: price }),
    });
    setLabel("");
    setUnitPrice("");
    await load();
  }

  return (
    <div className="border-t border-[var(--portal-border)] pt-3">
      <p className="text-xs text-[var(--scorp-muted)]">Menu custom (structure A)</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {offerings.map((o) => (
          <button
            key={o.id}
            type="button"
            className="rounded border border-[var(--portal-border)] px-2 py-1 text-xs text-[var(--scorp-text)]"
            onClick={() => onPick(o)}
          >
            {o.label} · {o.unitPrice} USD
          </button>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <input className="scorp-field text-sm" placeholder="Nouvelle offre" value={label} onChange={(e) => setLabel(e.target.value)} />
        <input
          className="scorp-field w-24 text-sm"
          placeholder="USD"
          value={unitPrice}
          onChange={(e) => setUnitPrice(e.target.value)}
        />
        <button type="button" className="scorp-btn-secondary text-xs" onClick={() => void createOffering()}>
          Enregistrer offre
        </button>
      </div>
    </div>
  );
}