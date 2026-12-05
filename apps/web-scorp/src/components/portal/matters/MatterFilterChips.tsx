import Link from "next/link";
import { matterOriginLabel, matterStatusLabel } from "@/lib/matter-labels";
import type { MatterListSearchParams } from "@/lib/matter-list-query";
import type { MatterOrigin, MatterStatus, MatterType } from "@khalandras/db-scorp";

const typeLabels: Record<MatterType, string> = {
  PENAL: "Pénal",
  AFFAIRES: "Affaires",
  CONSEIL: "Conseil",
};

function buildHref(params: MatterListSearchParams, omit: keyof MatterListSearchParams) {
  const next = { ...params };
  delete next[omit];
  const q = new URLSearchParams();
  if (next.q) q.set("q", next.q);
  if (next.type) q.set("type", next.type);
  if (next.origin) q.set("origin", next.origin);
  if (next.status) q.set("status", next.status);
  if (next.assigned) q.set("assigned", next.assigned);
  if (next.sort) q.set("sort", next.sort);
  if (next.scope) q.set("scope", next.scope);
  if (next.orgId) q.set("orgId", next.orgId);
  if (next.employment) q.set("employment", next.employment);
  const qs = q.toString();
  return qs ? `/portal/matters?${qs}` : "/portal/matters";
}

export function MatterFilterChips({ params }: { params: MatterListSearchParams }) {
  const chips: { key: keyof MatterListSearchParams; label: string }[] = [];
  if (params.q?.trim()) chips.push({ key: "q", label: `Recherche : ${params.q.trim()}` });
  if (params.type && params.type in typeLabels) {
    chips.push({ key: "type", label: typeLabels[params.type as MatterType] });
  }
  if (params.origin && params.origin in matterOriginLabel) {
    chips.push({ key: "origin", label: matterOriginLabel[params.origin as MatterOrigin] });
  }
  if (params.status && params.status in matterStatusLabel) {
    chips.push({ key: "status", label: matterStatusLabel[params.status as MatterStatus] });
  }
  if (params.assigned === "me") chips.push({ key: "assigned", label: "Assigné : moi" });
  if (params.assigned === "all") chips.push({ key: "assigned", label: "Tous les dossiers" });
  if (params.employment === "1") {
    chips.push({ key: "employment", label: "Conseil emploi" });
  }

  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {chips.map((c) => (
        <li key={c.key}>
          <Link
            href={buildHref(params, c.key)}
            className="inline-flex items-center gap-1 rounded border border-[var(--portal-cyber-border)] bg-[color-mix(in_srgb,var(--scorp-gold)_8%,transparent)] px-2 py-1 text-xs text-[var(--scorp-gold)] hover:border-[var(--scorp-gold)]"
          >
            {c.label}
            <span aria-hidden>×</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}