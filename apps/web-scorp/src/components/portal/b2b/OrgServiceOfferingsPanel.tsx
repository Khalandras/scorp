"use client";

import { useEffect, useState } from "react";
import { formatOrgOfferingChipLabel, type OrgOfferingRow } from "@/lib/b2b/org-offering-line";

type Offering = OrgOfferingRow & { active: boolean };

export function OrgServiceOfferingsPanel({
  organizationId,
  onPick,
}: {
  organizationId: string;
  onPick: (o: Offering) => void;
}) {
  const [offerings, setOfferings] = useState<Offering[]>([]);

  async function load() {
    const res = await fetch(`/api/portal/b2b/org-service-offerings?organizationId=${encodeURIComponent(organizationId)}`);
    if (!res.ok) return;
    const data = await res.json();
    setOfferings((data.offerings as Offering[]).filter((o) => o.active));
  }

  useEffect(() => {
    void load();
  }, [organizationId]);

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
            {formatOrgOfferingChipLabel(o)}
          </button>
        ))}
      </ul>
    </div>
  );
}